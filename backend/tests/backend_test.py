"""Comprehensive backend tests for GhumiGhumi API.

Covers: auth, trips, students, trek leaders, itinerary, attendance, location,
announcements, emergency alerts (with new PATCH + enrichment), admin stats,
parent access, payments (Stripe checkout), and the NEW assign-student endpoints.
"""

import os
import uuid
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://student-trips-3.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = os.environ.get("TEST_ADMIN_EMAIL", "anshsetiaxiia@gmail.com")
ADMIN_PASSWORD = os.environ.get("TEST_ADMIN_PASSWORD", "Ghumi@2026")
LEADER_EMAIL = os.environ.get("TEST_LEADER_EMAIL", "leader@ghumighumi.com")
LEADER_PASSWORD = os.environ.get("TEST_LEADER_PASSWORD", "Leader@2026")
STUDENT_EMAIL = os.environ.get("TEST_STUDENT_EMAIL", "student@ghumighumi.com")
STUDENT_PASSWORD = os.environ.get("TEST_STUDENT_PASSWORD", "Student@2026")
PARENT_TRIP_CODE = os.environ.get("TEST_PARENT_TRIP_CODE", "MANALI2027")
PARENT_PASSWORD = os.environ.get("TEST_PARENT_PASSWORD", "TREK@2027")


# ---------------- FIXTURES ----------------
@pytest.fixture(scope="session")
def http():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(http, email, password):
    r = http.post(f"{API}/auth/login", json={"email": email, "password": password})
    if r.status_code != 200:
        return None
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_token(http):
    tok = _login(http, ADMIN_EMAIL, ADMIN_PASSWORD)
    if not tok:
        pytest.skip("Admin login failed")
    return tok


@pytest.fixture(scope="session")
def leader_token(http):
    tok = _login(http, LEADER_EMAIL, LEADER_PASSWORD)
    if not tok:
        pytest.skip("Leader login failed")
    return tok


@pytest.fixture(scope="session")
def student_token(http):
    tok = _login(http, STUDENT_EMAIL, STUDENT_PASSWORD)
    if not tok:
        pytest.skip("Student login failed")
    return tok


def _auth_headers(tok):
    return {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def seed_trip(http, admin_token):
    """Create (or reuse) a trip for tests and assign the test trek leader."""
    code = f"TESTTRIP{uuid.uuid4().hex[:6].upper()}"
    payload = {
        "name": "TEST Himalayan Trek",
        "destination": "Manali",
        "start_date": "2027-06-01",
        "end_date": "2027-06-10",
        "description": "Test trip",
        "price": 15000,
        "sharing": {"double": 12000, "triple": 10000, "quad": 8000},
        "trip_code": code,
        "parent_password": "TEST@2027",
        "max_students": 20,
    }
    r = http.post(f"{API}/admin/trips", json=payload, headers=_auth_headers(admin_token))
    assert r.status_code == 200, f"Trip create failed: {r.status_code} {r.text}"
    trip = r.json()
    
    # Assign the session trek leader to the trip so trek leader authorization succeeds
    leaders_res = http.get(f"{API}/admin/trek-leaders", headers=_auth_headers(admin_token))
    if leaders_res.status_code == 200 and leaders_res.json():
        leader_id = leaders_res.json()[0]["id"]
        http.post(f"{API}/admin/trips/{trip['id']}/assign-trek-leader/{leader_id}", headers=_auth_headers(admin_token))

    return trip


# ---------------- HEALTH / ROOT ----------------
def test_root(http):
    r = http.get(f"{API}/")
    assert r.status_code == 200
    assert r.json().get("status") == "ok"


# ---------------- AUTH ----------------
def test_login_admin(http, admin_token):
    assert isinstance(admin_token, str) and len(admin_token) > 20


def test_login_leader(http, leader_token):
    assert leader_token


def test_login_student(http, student_token):
    assert student_token


def test_login_invalid(http):
    r = http.post(f"{API}/auth/login", json={"email": "no@no.com", "password": "bad"})
    assert r.status_code == 401


def test_google_auth_invalid(http):
    r = http.post(f"{API}/auth/google", json={"credential": "invalid_fake_token"})
    assert r.status_code == 400


def test_auth_me_student(http, student_token):
    r = http.get(f"{API}/auth/me", headers=_auth_headers(student_token))
    assert r.status_code == 200
    d = r.json()
    assert d["role"] == "student"
    assert d["email"] == STUDENT_EMAIL


def test_otp_and_register_flow(http):
    email = f"test_{uuid.uuid4().hex[:8]}@test.com"
    # Step 1: Send OTP and verify delivery & zero disclosure
    r_otp = http.post(f"{API}/auth/send-otp", json={"email": email})
    assert r_otp.status_code == 200
    data_otp = r_otp.json()
    assert data_otp["ok"] is True
    assert data_otp.get("email_sent") is True
    # Verify confidential OTP code is never leaked in response
    assert "otp_preview_dev" not in data_otp

    # Step 2: Attempt register with invalid OTP
    r_bad = http.post(f"{API}/auth/register", json={
        "email": email, "password": "Test@1234", "full_name": "TEST User",
        "contact_number": "+91 99999 88888", "otp": "000000"
    })
    assert r_bad.status_code == 400

    # Step 3: Standalone verify OTP endpoint rejects invalid code
    r_verify = http.post(f"{API}/auth/verify-otp", json={"email": email, "otp": "000000"})
    assert r_verify.status_code == 400

    # Step 4: Rapid resend triggers 30s cooldown rate-limiting
    r_cooldown = http.post(f"{API}/auth/send-otp", json={"email": email})
    assert r_cooldown.status_code == 429

def test_password_reset_otp_flow(http):
    # Step 1: Request password reset for existing student
    r_forgot = http.post(f"{API}/auth/forgot-password", json={"email": STUDENT_EMAIL})
    assert r_forgot.status_code == 200
    data_forgot = r_forgot.json()
    assert data_forgot["ok"] is True
    assert data_forgot.get("email_sent") is True
    # Verify confidential reset OTP code is never leaked
    assert "otp_preview_dev" not in data_forgot

    # Step 2: Reset password with invalid OTP
    r_reset_bad = http.post(f"{API}/auth/reset-password", json={
        "email": STUDENT_EMAIL, "otp": "999999", "new_password": "NewPassword@123"
    })
    assert r_reset_bad.status_code == 400

    # Step 3: Nonexistent account returns 404
    r_ghost = http.post(f"{API}/auth/forgot-password", json={"email": "nonexistent_reset_user@test.com"})
    assert r_ghost.status_code == 404

    # Step 4: Cooldown on rapid reset requests
    r_fast = http.post(f"{API}/auth/forgot-password", json={"email": STUDENT_EMAIL})
    assert r_fast.status_code == 429


# ---------------- TRIPS PUBLIC ----------------
def test_list_trips_public(http):
    r = http.get(f"{API}/trips")
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_get_trip_public(http, seed_trip):
    r = http.get(f"{API}/trips/{seed_trip['id']}")
    assert r.status_code == 200
    d = r.json()
    assert d["id"] == seed_trip["id"]
    assert "enrolled_count" in d


# ---------------- ADMIN TRIP MGMT ----------------
def test_admin_create_and_update_trip(http, admin_token, seed_trip):
    tid = seed_trip["id"]
    r = http.patch(f"{API}/admin/trips/{tid}", json={"description": "Updated desc"},
                   headers=_auth_headers(admin_token))
    assert r.status_code == 200
    assert r.json()["description"] == "Updated desc"


def test_non_admin_cannot_create_trip(http, student_token):
    r = http.post(f"{API}/admin/trips",
                  json={"name": "x", "destination": "x", "start_date": "2027-01-01",
                        "end_date": "2027-01-02", "description": "x", "price": 100,
                        "trip_code": "ZZZ", "parent_password": "x"},
                  headers=_auth_headers(student_token))
    assert r.status_code == 403


# ---------------- NEW: ASSIGN STUDENT ----------------
def test_admin_assign_and_unassign_student(http, admin_token, student_token, seed_trip):
    tid = seed_trip["id"]
    # Get student id
    prof = http.get(f"{API}/me/student-profile", headers=_auth_headers(student_token)).json()
    sid = prof["id"]

    # Assign
    r = http.post(f"{API}/admin/trips/{tid}/assign-student/{sid}",
                  headers=_auth_headers(admin_token))
    assert r.status_code == 200

    # Verify student side
    prof2 = http.get(f"{API}/me/student-profile", headers=_auth_headers(student_token)).json()
    assert tid in prof2.get("trip_ids", [])

    # Verify trip side (need admin visibility via /trips/{id}/full)
    view = http.get(f"{API}/trips/{tid}/full", headers=_auth_headers(admin_token)).json()
    trip_data = view.get("trip", view)
    assert sid in trip_data.get("assigned_student_ids", [])

    # Unassign
    r2 = http.delete(f"{API}/admin/trips/{tid}/assign-student/{sid}",
                     headers=_auth_headers(admin_token))
    assert r2.status_code == 200
    prof3 = http.get(f"{API}/me/student-profile", headers=_auth_headers(student_token)).json()
    assert tid not in prof3.get("trip_ids", [])


def test_non_admin_cannot_assign_student(http, leader_token, student_token, seed_trip):
    tid = seed_trip["id"]
    prof = http.get(f"{API}/me/student-profile", headers=_auth_headers(student_token)).json()
    sid = prof["id"]
    r = http.post(f"{API}/admin/trips/{tid}/assign-student/{sid}",
                  headers=_auth_headers(leader_token))
    assert r.status_code == 403


def test_assign_student_unknown(http, admin_token, seed_trip):
    r = http.post(f"{API}/admin/trips/{seed_trip['id']}/assign-student/no-such-id",
                  headers=_auth_headers(admin_token))
    assert r.status_code == 404


# ---------------- STUDENTS / TREK LEADERS listing ----------------
def test_admin_list_students(http, admin_token):
    r = http.get(f"{API}/admin/students", headers=_auth_headers(admin_token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_admin_list_trek_leaders(http, admin_token):
    r = http.get(f"{API}/admin/trek-leaders", headers=_auth_headers(admin_token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_student_profile_update(http, student_token):
    r = http.patch(f"{API}/me/student-profile",
                   json={"blood_group": "A+"},
                   headers=_auth_headers(student_token))
    assert r.status_code == 200
    assert r.json()["blood_group"] == "A+"


# ---------------- ITINERARY ----------------
@pytest.fixture(scope="session")
def itinerary_item(http, admin_token, seed_trip):
    tid = seed_trip["id"]
    r = http.post(f"{API}/admin/trips/{tid}/itinerary",
                  json={"day": 1, "title": "Arrive", "description": "Reach base", "scheduled_time": "Day 1 - 09:00"},
                  headers=_auth_headers(admin_token))
    assert r.status_code == 200
    return r.json()


def test_itinerary_created(itinerary_item):
    assert itinerary_item["title"] == "Arrive"


def test_itinerary_update_by_admin(http, admin_token, itinerary_item):
    iid = itinerary_item["id"]
    r = http.patch(f"{API}/itinerary/{iid}", json={"status": "completed", "notes": "done"},
                   headers=_auth_headers(admin_token))
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "completed"
    assert d["notes"] == "done"


# ---------------- ATTENDANCE ----------------
def test_attendance_mark(http, admin_token, seed_trip):
    r = http.post(f"{API}/attendance/mark",
                  json={"trip_id": seed_trip["id"], "date": "2027-06-01",
                        "slot": "morning", "records": {"stu1": "present"}},
                  headers=_auth_headers(admin_token))
    assert r.status_code == 200
    r2 = http.get(f"{API}/attendance/{seed_trip['id']}", headers=_auth_headers(admin_token))
    assert r2.status_code == 200
    assert len(r2.json()) >= 1


# ---------------- LOCATION ----------------
def test_location_update_and_get(http, admin_token, seed_trip):
    r = http.post(f"{API}/location/update",
                  json={"trip_id": seed_trip["id"], "lat": 32.24, "lng": 77.19,
                        "altitude": 2050, "next_destination": "Camp 1"},
                  headers=_auth_headers(admin_token))
    assert r.status_code == 200
    r2 = http.get(f"{API}/location/{seed_trip['id']}", headers=_auth_headers(admin_token))
    assert r2.status_code == 200
    assert len(r2.json()) >= 1


# ---------------- ANNOUNCEMENTS ----------------
def test_announcement_create(http, admin_token, seed_trip):
    r = http.post(f"{API}/admin/announcements",
                  json={"trip_id": seed_trip["id"], "title": "Notice", "message": "Hello"},
                  headers=_auth_headers(admin_token))
    assert r.status_code == 200
    r2 = http.get(f"{API}/announcements/{seed_trip['id']}", headers=_auth_headers(admin_token))
    assert r2.status_code == 200
    assert any(a["title"] == "Notice" for a in r2.json())


# ---------------- EMERGENCY (NEW: enrichment + PATCH) ----------------
@pytest.fixture(scope="session")
def emergency_alert(http, leader_token, seed_trip):
    r = http.post(f"{API}/emergency/alert",
                  json={"trip_id": seed_trip["id"], "message": "Test emergency",
                        "severity": "high"},
                  headers=_auth_headers(leader_token))
    assert r.status_code == 200
    return r.json()


def test_admin_list_emergency_enriched(http, admin_token, emergency_alert, seed_trip):
    r = http.get(f"{API}/admin/emergency-alerts", headers=_auth_headers(admin_token))
    assert r.status_code == 200
    alerts = r.json()
    match = next((a for a in alerts if a["id"] == emergency_alert["id"]), None)
    assert match is not None
    # Enrichment fields present
    assert "trip_name" in match
    assert "trip_destination" in match
    assert "trip_code" in match
    assert match["trip_name"] == seed_trip["name"]
    assert match["trip_destination"] == seed_trip["destination"]
    assert match["trip_code"] == seed_trip["trip_code"]


def test_admin_alerts_unknown_trip_shows_unknown(http, admin_token):
    """Manually insert an alert referencing a non-existent trip to test the fallback."""
    r = http.post(f"{API}/emergency/alert",
                  json={"trip_id": "nonexistent-trip-id-xyz", "message": "Ghost",
                        "severity": "low"},
                  headers=_auth_headers(admin_token))
    assert r.status_code == 200
    alert_id = r.json()["id"]
    lst = http.get(f"{API}/admin/emergency-alerts", headers=_auth_headers(admin_token)).json()
    ghost = next((a for a in lst if a["id"] == alert_id), None)
    assert ghost is not None
    assert ghost["trip_name"] == "Unknown trip"


def test_patch_emergency_alert_status(http, admin_token, emergency_alert):
    aid = emergency_alert["id"]
    r = http.patch(f"{API}/admin/emergency-alerts/{aid}", json={"status": "acknowledged"},
                   headers=_auth_headers(admin_token))
    assert r.status_code == 200
    # verify
    lst = http.get(f"{API}/admin/emergency-alerts", headers=_auth_headers(admin_token)).json()
    m = next(a for a in lst if a["id"] == aid)
    assert m["status"] == "acknowledged"

    # resolve
    r2 = http.patch(f"{API}/admin/emergency-alerts/{aid}", json={"status": "resolved"},
                    headers=_auth_headers(admin_token))
    assert r2.status_code == 200
    lst2 = http.get(f"{API}/admin/emergency-alerts", headers=_auth_headers(admin_token)).json()
    m2 = next(a for a in lst2 if a["id"] == aid)
    assert m2["status"] == "resolved"


def test_patch_emergency_invalid_status(http, admin_token, emergency_alert):
    r = http.patch(f"{API}/admin/emergency-alerts/{emergency_alert['id']}",
                   json={"status": "bogus"},
                   headers=_auth_headers(admin_token))
    assert r.status_code == 400


def test_patch_emergency_requires_admin(http, leader_token, emergency_alert):
    r = http.patch(f"{API}/admin/emergency-alerts/{emergency_alert['id']}",
                   json={"status": "resolved"},
                   headers=_auth_headers(leader_token))
    assert r.status_code == 403


# ---------------- ADMIN STATS ----------------
def test_admin_stats(http, admin_token):
    r = http.get(f"{API}/admin/stats", headers=_auth_headers(admin_token))
    assert r.status_code == 200
    d = r.json()
    for k in ("total_trips", "upcoming_trips", "total_students",
              "total_trek_leaders", "open_alerts"):
        assert k in d


# ---------------- PAYMENTS (WHATSAPP MANUAL RESERVATION) ----------------
def _create_isolated_checkout_env(http, admin_token, custom_trip_params=None):
    """Creates an isolated student and trip to guarantee zero test interference."""
    r_stu = http.post(f"{API}/staging/create-student")
    if r_stu.status_code == 200:
        stu_token = r_stu.json()["token"]
    else:
        stu_token = _login(http, STUDENT_EMAIL, STUDENT_PASSWORD)
    
    code = f"CHK{uuid.uuid4().hex[:6].upper()}"
    trip_payload = {
        "name": f"Isolated Trek {code}",
        "destination": "Kullu",
        "start_date": "2027-08-01",
        "end_date": "2027-08-10",
        "description": "Isolated checkout testing trip",
        "price": 15000,
        "sharing": {"double": 12000, "triple": 10000, "quad": 8000},
        "trip_code": code,
        "parent_password": "TEST@2027",
        "max_students": 25,
    }
    if custom_trip_params:
        trip_payload.update(custom_trip_params)
    r_trip = http.post(f"{API}/admin/trips", json=trip_payload, headers=_auth_headers(admin_token))
    assert r_trip.status_code == 200, r_trip.text
    trip = r_trip.json()
    return stu_token, trip


def test_checkout_student_single(http, admin_token):
    stu_token, trip = _create_isolated_checkout_env(http, admin_token)
    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": trip["id"], "sharing_type": "single",
                        "origin_url": BASE_URL},
                  headers=_auth_headers(stu_token))
    assert r.status_code == 200, r.text
    d = r.json()
    assert d.get("ok") is True
    assert "whatsapp_url" in d
    assert "919149151900" in d["whatsapp_url"]
    assert "session_id" in d
    sid_ = d["session_id"]
    st = http.get(f"{API}/payments/status/{sid_}", headers=_auth_headers(stu_token)).json()
    assert st["status"] == "unpaid"
    assert st["amount"] == trip["price"]


@pytest.mark.parametrize("sharing_type,expected_key", [
    ("double", "double"), ("triple", "triple"), ("quad", "quad")
])
def test_checkout_sharing_prices(http, admin_token, sharing_type, expected_key):
    stu_token, trip = _create_isolated_checkout_env(http, admin_token)
    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": trip["id"], "sharing_type": sharing_type,
                        "origin_url": BASE_URL},
                  headers=_auth_headers(stu_token))
    assert r.status_code == 200, r.text
    d = r.json()
    assert d.get("ok") is True
    assert "whatsapp_url" in d
    assert "919149151900" in d["whatsapp_url"]
    st = http.get(f"{API}/payments/status/{d['session_id']}", headers=_auth_headers(stu_token)).json()
    expected_amount = trip["sharing"][expected_key]
    assert st["amount"] == expected_amount, f"Expected {expected_amount}, got {st['amount']}"
    assert st["status"] == "unpaid"


def test_checkout_duplicate_registration_rejected(http, admin_token):
    stu_token, trip = _create_isolated_checkout_env(http, admin_token)
    r1 = http.post(f"{API}/payments/checkout",
                   json={"trip_id": trip["id"], "sharing_type": "single", "origin_url": BASE_URL},
                   headers=_auth_headers(stu_token))
    assert r1.status_code == 200
    r2 = http.post(f"{API}/payments/checkout",
                   json={"trip_id": trip["id"], "sharing_type": "single", "origin_url": BASE_URL},
                   headers=_auth_headers(stu_token))
    assert r2.status_code == 400
    assert "already registered" in r2.text.lower()


def test_checkout_by_admin_rejected(http, admin_token, seed_trip):
    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": seed_trip["id"], "sharing_type": "single",
                        "origin_url": BASE_URL},
                  headers=_auth_headers(admin_token))
    assert r.status_code == 403


def test_checkout_by_leader_rejected(http, leader_token, seed_trip):
    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": seed_trip["id"], "sharing_type": "single",
                        "origin_url": BASE_URL},
                  headers=_auth_headers(leader_token))
    assert r.status_code == 403


# ---------------- PARENT ACCESS ----------------
def test_parent_login_and_dashboard(http):
    r = http.post(f"{API}/auth/parent-login",
                  json={"trip_code": PARENT_TRIP_CODE, "password": PARENT_PASSWORD})
    if r.status_code == 404:
        pytest.skip("Parent trip MANALI2027 not seeded")
    assert r.status_code == 200
    tok = r.json()["access_token"]
    d = http.get(f"{API}/parent/dashboard", headers=_auth_headers(tok))
    assert d.status_code == 200


# ---------------- OPTIONAL ACTIVITIES & TIERED DISCOUNTS ----------------
def test_checkout_single_activity_no_tier(http, admin_token):
    act1 = {"id": "act_boat", "name": "Boating", "price": 150, "capacity": 20, "description": "Pedal boating"}
    act2 = {"id": "act_zip", "name": "Zip-lining", "price": 200, "capacity": 20, "description": "Zip-line ride"}
    stu_token, trip = _create_isolated_checkout_env(http, admin_token, custom_trip_params={
        "optional_activities": [act1, act2],
        "activity_discounts_enabled": True,
        "activity_discount_tiers": [{"min_activities": 2, "discount_amount": 100}]
    })

    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": trip["id"], "sharing_type": "single",
                        "activity_ids": ["act_boat"],
                        "origin_url": BASE_URL},
                  headers=_auth_headers(stu_token))
    assert r.status_code == 200, r.text
    d = r.json()
    assert "whatsapp_url" in d
    assert "919149151900" in d["whatsapp_url"]
    st = http.get(f"{API}/payments/status/{d['session_id']}", headers=_auth_headers(stu_token)).json()
    expected_amount = trip["price"] + 150
    assert st["amount"] == expected_amount, f"Expected {expected_amount}, got {st['amount']}"
    assert st["status"] == "unpaid"


def test_checkout_flat_discount_tier_2(http, admin_token):
    act1 = {"id": "act_boat", "name": "Boating", "price": 150, "capacity": 20, "description": "Pedal boating"}
    act2 = {"id": "act_zip", "name": "Zip-lining", "price": 200, "capacity": 20, "description": "Zip-line ride"}
    tiers = [{"min_activities": 2, "discount_amount": 100}, {"min_activities": 3, "discount_amount": 200}]
    stu_token, trip = _create_isolated_checkout_env(http, admin_token, custom_trip_params={
        "optional_activities": [act1, act2],
        "activity_discounts_enabled": True,
        "activity_discount_tiers": tiers
    })

    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": trip["id"], "sharing_type": "single",
                        "activity_ids": ["act_boat", "act_zip"],
                        "origin_url": BASE_URL},
                  headers=_auth_headers(stu_token))
    assert r.status_code == 200, r.text
    d = r.json()
    assert "whatsapp_url" in d
    assert "919149151900" in d["whatsapp_url"]
    st = http.get(f"{API}/payments/status/{d['session_id']}", headers=_auth_headers(stu_token)).json()
    expected_amount = trip["price"] + 250
    assert st["amount"] == expected_amount, f"Expected {expected_amount}, got {st['amount']}"
    assert st["status"] == "unpaid"


def test_checkout_discount_capped_at_subtotal(http, admin_token):
    act1 = {"id": "act_cheap1", "name": "Cheap Act 1", "price": 30, "capacity": 50, "description": "Cheap"}
    act2 = {"id": "act_cheap2", "name": "Cheap Act 2", "price": 40, "capacity": 50, "description": "Cheap"}
    tiers = [{"min_activities": 2, "discount_amount": 100}]
    stu_token, trip = _create_isolated_checkout_env(http, admin_token, custom_trip_params={
        "optional_activities": [act1, act2],
        "activity_discounts_enabled": True,
        "activity_discount_tiers": tiers
    })

    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": trip["id"], "sharing_type": "single",
                        "activity_ids": ["act_cheap1", "act_cheap2"],
                        "origin_url": BASE_URL},
                  headers=_auth_headers(stu_token))
    assert r.status_code == 200, r.text
    d = r.json()
    assert "whatsapp_url" in d
    assert "919149151900" in d["whatsapp_url"]
    st = http.get(f"{API}/payments/status/{d['session_id']}", headers=_auth_headers(stu_token)).json()
    expected_amount = trip["price"] + 0
    assert st["amount"] == expected_amount, f"Expected {expected_amount}, got {st['amount']}"
    assert st["status"] == "unpaid"


def test_checkout_referral_attribution(http, admin_token):
    ref_code = f"AMB{uuid.uuid4().hex[:6].upper()}"
    http.post(f"{API}/referrals", json={"name": "Ambassador", "code": ref_code}, headers=_auth_headers(admin_token))

    stu_token, trip = _create_isolated_checkout_env(http, admin_token)
    r = http.post(f"{API}/payments/checkout",
                  json={"trip_id": trip["id"], "sharing_type": "single",
                        "referral_code": ref_code, "origin_url": BASE_URL},
                  headers=_auth_headers(stu_token))
    assert r.status_code == 200
    d = r.json()
    sid_ = d["session_id"]
    v = http.get(f"{API}/payments/verify?session_id={sid_}", headers=_auth_headers(stu_token)).json()
    assert v.get("referral_code") == ref_code


def test_activities_report(http, admin_token, seed_trip):
    r = http.get(f"{API}/admin/activities-report?trip_id={seed_trip['id']}", headers=_auth_headers(admin_token))
    assert r.status_code == 200, r.text
    data = r.json()
    assert "summary" in data
    assert "activities" in data
    assert "tier_breakdown" in data
    assert "total_activity_revenue" in data["summary"]
    assert "total_discount_awarded" in data["summary"]


# ---------------- FEATURED PROMOTION ----------------
def test_featured_promo_admin_and_public(http, admin_token, seed_trip):
    # 1. Update featured promo configuration
    promo_payload = {
        "enabled": True,
        "trip_id": seed_trip["id"],
        "promo_start": "",
        "promo_end": "",
        "redisplay_hours": 24,
        "priority": 1,
    }
    r = http.put(f"{API}/admin/featured-promo", json=promo_payload, headers=_auth_headers(admin_token))
    assert r.status_code == 200, r.text
    assert r.json()["ok"] is True

    # 2. Verify public endpoint returns active promo
    r_pub = http.get(f"{API}/featured-promo")
    assert r_pub.status_code == 200, r_pub.text
    pub_data = r_pub.json()
    assert pub_data["active"] is True
    assert pub_data["trip"]["id"] == seed_trip["id"]

    # 3. Disable promo and verify public endpoint returns inactive
    http.put(f"{API}/admin/featured-promo", json={"enabled": False, "trip_id": seed_trip["id"]}, headers=_auth_headers(admin_token))
    r_pub_disabled = http.get(f"{API}/featured-promo")
    assert r_pub_disabled.status_code == 200
    assert r_pub_disabled.json()["active"] is False


# ---------------- CLEANUP ----------------
@pytest.fixture(scope="session", autouse=True)
def cleanup(http, admin_token, seed_trip):
    yield
    # Delete created trip
    try:
        http.delete(f"{API}/admin/trips/{seed_trip['id']}", headers=_auth_headers(admin_token))
    except Exception:
        pass
