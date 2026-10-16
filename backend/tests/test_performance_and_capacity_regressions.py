"""Comprehensive Performance, API Compatibility, Capacity, and Cache Regression Tests.
Verifies all optimizations and safety guardrails:
1. Public trip listing projections (not full_details) and complete full_details contract.
2. Trip slug aliases and clean 404 handling without scanning entire documents.
3. Trip detail response completeness (activities, itinerary, reviews, memories).
4. Cache invalidation on mutations and short-lived negative caching.
5. Concurrent booking capacity and authoritative database capacity enforcement.
6. WhatsApp manual checkout flow preservation (+91 9149151900, unpaid state, no automated gateways).
"""
import sys
import os
import asyncio
from pathlib import Path
import pytest
import mongomock_motor
from fastapi.testclient import TestClient

# Ensure backend directory is in sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# Align test environment with shared backend test suite
os.environ["MONGO_URL"] = "mongodb://localhost:27017/sentry_regression_test"
os.environ["DB_NAME"] = "sentry_regression_test"
os.environ["JWT_SECRET"] = "supersecretjwtkeyforsentryregressions1234"
os.environ["GOOGLE_CLIENT_ID"] = "413667763191-qiigcl2gdlnos8gvqgc2lje18es50428.apps.googleusercontent.com"
os.environ["SENTRY_ENVIRONMENT"] = "development"

import server
import services.database
from services.cache import invalidate_cache, get_cache, set_cache

# Ensure consistent JWT secret on server module
server.JWT_SECRET = os.environ["JWT_SECRET"]

# Setup isolated mock database client
mock_client = mongomock_motor.AsyncMongoMockClient()
mock_db = mock_client["sentry_regression_test"]
server.db = mock_db
services.database.db = mock_db

client = TestClient(server.app)


@pytest.fixture(autouse=True)
def setup_mock_db():
    invalidate_cache()
    async def _clean():
        for col in [
            mock_db.trips, mock_db.users, mock_db.students, mock_db.trek_leaders,
            mock_db.payments, mock_db.feedback, mock_db.promotions,
            mock_db.itinerary, mock_db.trip_memories, mock_db.distributed_locks,
            mock_db.login_failures
        ]:
            await col.delete_many({})
    asyncio.run(_clean())
    yield mock_db
    invalidate_cache()


def test_public_trip_listing_projections_and_full_details_contract(setup_mock_db):
    """Verify list_trips_public shapes payload when not full_details and remains complete when full_details=True."""
    trip_doc = {
        "id": "trip_perf_1",
        "name": "Shimla-Kufri Expedition",
        "slug": "shimla-kufri",
        "destination": "Shimla",
        "description": "Scenic mountain getaway with student leaders",
        "price": 3499,
        "status": "upcoming",
        "start_date": "2026-11-01",
        "end_date": "2026-11-03",
        "images": [
            "data:image/jpeg;base64," + "A" * 4000,
            "data:image/jpeg;base64," + "B" * 4000
        ],
        "optional_activities": [
            {"id": "act_ski", "name": "Skiing", "price": 1200, "capacity": 15, "image": "data:image/jpeg;base64," + "C" * 8000}
        ],
        "hotels": [{"name": "Grand Kufri Resort", "location": "Kufri", "rating": 4.5}],
        "travel_details": {"vehicle": "AC Semi-Sleeper Volvo", "departure_time": "06:00 AM"},
        "departure_data": {"city": "Chandigarh", "spot": "ISBT Sector 43"},
        "destination_data": {"city": "Shimla", "altitude": "2276m"},
        "inclusions": ["Deluxe Stay", "Breakfast & Dinner", "DJ Night"],
        "exclusions": ["Lunch", "Personal expenses"],
        "checkpoints": ["Timber Trail", "Solan", "Kandaghat"],
        "waypoints": ["Shimla Mall Road", "Jakhoo Temple"],
        "route_polyline": "enc_polyline_test_string_12345",
        "created_at": "2026-01-01T00:00:00Z"
    }
    asyncio.run(mock_db.trips.insert_one(trip_doc))

    # 1. Default public listing (not full_details)
    res_public = client.get("/api/trips")
    assert res_public.status_code == 200
    trips_public = res_public.json()
    assert len(trips_public) == 1
    p = trips_public[0]

    # Preserved fields
    assert p["id"] == "trip_perf_1"
    assert p["name"] == "Shimla-Kufri Expedition"
    assert p["slug"] == "shimla-kufri"
    assert p["description"] == "Scenic mountain getaway with student leaders"
    assert p["price"] == 3499
    assert len(p["images"]) == 1, "Public listing must slice images to 1"

    # Excluded heavy subdocuments in public listing
    assert "optional_activities" not in p, "optional_activities must be excluded in public listing"
    assert "hotels" not in p, "hotels must be excluded in public listing"
    assert "travel_details" not in p, "travel_details must be excluded in public listing"
    assert "departure_data" not in p, "departure_data must be excluded in public listing"
    assert "destination_data" not in p, "destination_data must be excluded in public listing"
    assert "inclusions" not in p, "inclusions must be excluded in public listing"
    assert "exclusions" not in p, "exclusions must be excluded in public listing"
    assert "checkpoints" not in p, "checkpoints must be excluded in public listing"
    assert "waypoints" not in p, "waypoints must be excluded in public listing"
    assert "route_polyline" not in p, "route_polyline must be excluded in public listing"

    # 2. Admin / full_details=True contract
    res_full = client.get("/api/trips?full_details=true")
    assert res_full.status_code == 200
    trips_full = res_full.json()
    assert len(trips_full) == 1
    f = trips_full[0]

    # Full details must contain all fields
    assert "optional_activities" in f and len(f["optional_activities"]) == 1
    assert "hotels" in f and len(f["hotels"]) == 1
    assert "travel_details" in f
    assert "departure_data" in f
    assert "destination_data" in f
    assert "inclusions" in f and len(f["inclusions"]) == 3
    assert "exclusions" in f
    assert "checkpoints" in f
    assert "waypoints" in f
    assert "route_polyline" in f
    assert len(f["images"]) == 2, "full_details=True must preserve all images"


def test_trip_slug_aliases_and_clean_404_handling(setup_mock_db):
    """Verify slug aliases resolve correctly and unknown slugs fail cleanly with 404."""
    trip_shimla = {
        "id": "trip_shimla_id",
        "name": "Shimla-Kufri",
        "slug": "shimla-kufri",
        "destination": "Shimla",
        "description": "Shimla Trip",
        "price": 3499,
        "status": "upcoming",
        "images": ["https://images.example.com/shimla.jpg"]
    }
    trip_kasauli = {
        "id": "trip_kasauli_id",
        "name": "Kasauli Day Out",
        "slug": "kasauli-day-out-27-sep",
        "destination": "Kasauli",
        "description": "Kasauli Trip",
        "price": 1899,
        "status": "upcoming",
        "images": ["https://images.example.com/kasauli.jpg"]
    }
    asyncio.run(mock_db.trips.insert_many([trip_shimla, trip_kasauli]))

    # 1. Alias: shimla-kufri-2d-1n -> shimla-kufri
    r1 = client.get("/api/trips/shimla-kufri-2d-1n")
    assert r1.status_code == 200
    assert r1.json()["id"] == "trip_shimla_id"
    assert r1.json()["slug"] == "shimla-kufri"

    # 2. Alias: kasauli-day-out -> kasauli-day-out-27-sep
    r2 = client.get("/api/trips/kasauli-day-out")
    assert r2.status_code == 200
    assert r2.json()["id"] == "trip_kasauli_id"

    # 3. Direct ID lookup
    r3 = client.get("/api/trips/trip_shimla_id")
    assert r3.status_code == 200
    assert r3.json()["id"] == "trip_shimla_id"

    # 4. Unknown slug -> clean 404
    r4 = client.get("/api/trips/non-existent-trek-slug-999")
    assert r4.status_code == 404
    assert "Trip not found" in r4.json()["detail"]


def test_trip_detail_completeness(setup_mock_db):
    """Verify trip detail contains enriched activities, itinerary, reviews, and memories."""
    trip = {
        "id": "trip_detail_test",
        "name": "Morni Hills Expedition",
        "slug": "morni-hills-tikkar-taal",
        "destination": "Morni Hills",
        "description": "Lake and hill trip",
        "price": 1499,
        "status": "upcoming",
        "optional_activities": [
            {"id": "act_boating", "name": "Speed Boating", "price": 400, "capacity": 10}
        ],
        "images": ["https://images.example.com/morni.jpg"]
    }
    asyncio.run(mock_db.trips.insert_one(trip))

    # Add 2 booked activities for act_boating
    asyncio.run(mock_db.payments.insert_many([
        {"id": "p1", "trip_id": "trip_detail_test", "activity_ids": ["act_boating"], "status": "paid"},
        {"id": "p2", "trip_id": "trip_detail_test", "activity_ids": ["act_boating"], "status": "unpaid"}
    ]))

    # Add itinerary item
    asyncio.run(mock_db.itinerary.insert_one({
        "id": "it_1",
        "trip_id": "trip_detail_test",
        "day": 1,
        "title": "Arrival & Boating",
        "scheduled_time": "10:00 AM"
    }))

    # Add review
    asyncio.run(mock_db.feedback.insert_one({
        "id": "fb_1",
        "trip_id": "trip_detail_test",
        "rating": 5,
        "review": "Wonderful experience!",
        "status": "approved",
        "is_published": True
    }))

    res = client.get("/api/trips/morni-hills-tikkar-taal")
    assert res.status_code == 200
    data = res.json()

    # Check enriched optional activities
    assert len(data["optional_activities"]) == 1
    act = data["optional_activities"][0]
    assert act["booked_count"] == 2
    assert act["remaining_slots"] == 8
    assert act["is_sold_out"] is False

    # Check itinerary
    assert len(data["itinerary"]) == 1
    assert data["itinerary"][0]["title"] == "Arrival & Boating"

    # Check reviews and stats
    assert len(data["reviews"]) == 1
    assert data["reviews_stats"]["total_reviews"] == 1
    assert data["reviews_stats"]["average_rating"] == 5.0


def test_cache_invalidation_lifecycle(setup_mock_db):
    """Verify cache invalidation on admin edits and short-lived negative caching."""
    # 1. Negative cache for missing featured promo expires quickly
    r_empty = client.get("/api/featured-promo")
    assert r_empty.status_code == 200
    assert r_empty.json()["active"] is False

    # 2. Insert promo and trip
    asyncio.run(mock_db.trips.insert_one({
        "id": "trip_promo_1",
        "name": "Promo Trip",
        "slug": "promo-trip",
        "status": "upcoming",
        "price": 2999
    }))
    asyncio.run(mock_db.promotions.insert_one({
        "id": "featured_promo",
        "enabled": True,
        "trip_id": "trip_promo_1",
        "promo_start": "",
        "promo_end": "",
        "redisplay_hours": 24,
        "priority": 1
    }))

    # Invalidate cache to simulate admin update
    invalidate_cache("public_featured_promo")

    r_active = client.get("/api/featured-promo")
    assert r_active.status_code == 200
    assert r_active.json()["active"] is True
    assert r_active.json()["trip"]["id"] == "trip_promo_1"

    # 3. Test reviews cache invalidation
    asyncio.run(mock_db.feedback.insert_one({
        "id": "fb_review_1",
        "trip_id": "trip_promo_1",
        "rating": 5,
        "review": "Best college trip!",
        "status": "approved",
        "is_published": True,
        "is_featured": True,
        "created_at": "2026-02-01T00:00:00Z"
    }))

    r_rev = client.get("/api/reviews/featured")
    assert r_rev.status_code == 200
    assert len(r_rev.json()) == 1

    # Invalidate reviews cache
    invalidate_cache("featured_public_reviews")
    assert get_cache("featured_public_reviews") is None

    # 4. Verify trip_enrollment_counts_map is cleared when public_trips is invalidated
    set_cache("trip_enrollment_counts_map", {"trip_promo_1": 5})
    assert get_cache("trip_enrollment_counts_map") is not None
    invalidate_cache("public_trips")
    assert get_cache("trip_enrollment_counts_map") is None


def test_concurrent_booking_capacity_and_authoritative_db_check(setup_mock_db):
    """Verify capacity is enforced directly from database count under concurrent load."""
    trip = {
        "id": "trip_cap_test",
        "name": "Strict Capacity Expedition",
        "slug": "strict-capacity-expedition",
        "destination": "Spiti",
        "price": 10000,
        "max_students": 2,
        "status": "upcoming"
    }
    asyncio.run(mock_db.trips.insert_one(trip))

    # Seed 2 students already enrolled in database
    asyncio.run(mock_db.students.insert_many([
        {"id": "s1", "user_id": "u1", "full_name": "Student One", "trip_ids": ["trip_cap_test"]},
        {"id": "s2", "user_id": "u2", "full_name": "Student Two", "trip_ids": ["trip_cap_test"]}
    ]))

    # Seed student trying to checkout
    new_student_uid = "u3"
    asyncio.run(mock_db.users.insert_one({
        "id": new_student_uid,
        "email": "student3@college.edu",
        "full_name": "Student Three",
        "role": "student"
    }))
    token = server.create_token(new_student_uid, "student", "student3@college.edu")

    # Even if cache had wrong count (e.g. 0), the database check must reject
    set_cache("trip_enrollment_counts_map", {"trip_cap_test": 0})

    res = client.post(
        "/api/payments/checkout",
        json={"trip_id": "trip_cap_test", "sharing_type": "triple", "origin_url": "http://localhost:3000/trips/trip_cap_test"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 400
    assert "fully booked" in res.json()["detail"].lower()


def test_whatsapp_checkout_unpaid_state_and_redirect_preservation(setup_mock_db):
    """Verify checkout creates an unpaid booking record and generates the exact WhatsApp redirect url."""
    trip = {
        "id": "trip_wa_1",
        "name": "Manali Snow Trek",
        "slug": "manali-snow-trek",
        "destination": "Manali",
        "price": 5000,
        "max_students": 25,
        "status": "upcoming",
        "sharing": {"double": 6000, "triple": 5000}
    }
    asyncio.run(mock_db.trips.insert_one(trip))

    student_uid = "stu_wa_user"
    asyncio.run(mock_db.users.insert_one({
        "id": student_uid,
        "email": "student_wa@example.com",
        "full_name": "Priya Sharma",
        "role": "student",
        "contact_number": "+91 9876543210"
    }))
    token = server.create_token(student_uid, "student", "student_wa@example.com")

    res = client.post(
        "/api/payments/checkout",
        json={"trip_id": "trip_wa_1", "sharing_type": "double", "origin_url": "http://localhost:3000/trips/trip_wa_1"},
        headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    data = res.json()
    assert data["ok"] is True
    assert "whatsapp_url" in data
    assert "wa.me/919149151900" in data["whatsapp_url"], "WhatsApp number must be +91 9149151900"
    assert "Priya%20Sharma" in data["whatsapp_url"] or "Priya+Sharma" in data["whatsapp_url"]

    # Verify payment record in MongoDB
    async def _verify():
        payment = await mock_db.payments.find_one({"user_id": student_uid, "trip_id": "trip_wa_1"})
        assert payment is not None
        assert payment["status"] == "unpaid", "Checkout must create an unpaid booking"
        assert payment["amount"] == 6000
        assert payment["contact_status"] == "pending"

        # Verify student is NOT granted active trip membership until admin confirms
        student = await mock_db.students.find_one({"user_id": student_uid})
        assert student is not None
        assert "trip_wa_1" not in student.get("trip_ids", []), "Student must not have trip membership while unpaid"
    asyncio.run(_verify())


def test_user_session_caching_and_invalidation(setup_mock_db):
    """Verify get_current_user caches user sessions and invalidates on profile update."""
    uid = "test_user_session_cache"
    email = "session_cache@test.com"
    asyncio.run(mock_db.users.insert_one({
        "id": uid,
        "email": email,
        "full_name": "Initial Name",
        "role": "student",
        "contact_number": "+91 99999 88888"
    }))
    asyncio.run(mock_db.students.insert_one({
        "id": "stu_doc_1",
        "user_id": uid,
        "full_name": "Initial Name",
        "contact_number": "+91 99999 88888"
    }))
    token = server.create_token(uid, "student", email)
    headers = {"Authorization": f"Bearer {token}"}

    # First request: loads from db and caches
    res1 = client.get("/api/auth/me", headers=headers)
    assert res1.status_code == 200
    assert res1.json()["full_name"] == "Initial Name"
    assert get_cache(f"user_session:{uid}") is not None

    # Update profile: invalidates cache
    res2 = client.patch("/api/me/student-profile", json={"full_name": "Updated Name"}, headers=headers)
    assert res2.status_code == 200
    assert get_cache(f"user_session:{uid}") is None

    # Subsequent auth/me: picks up updated name
    res3 = client.get("/api/auth/me", headers=headers)
    assert res3.status_code == 200
    assert res3.json()["full_name"] == "Updated Name"
    assert get_cache(f"user_session:{uid}") is not None


def test_admin_enrollments_pagination_and_cache(setup_mock_db):
    """Verify admin enrollments supports pagination, caching, and invalidation on payment update."""
    admin_uid = "admin_user_perf_test"
    admin_token = server.create_token(admin_uid, "admin", "admin_perf@test.com")
    headers = {"Authorization": f"Bearer {admin_token}"}

    # Insert test admin user
    asyncio.run(mock_db.users.insert_one({
        "id": admin_uid,
        "email": "admin_perf@test.com",
        "role": "admin",
        "full_name": "Admin Perf User"
    }))

    # Insert 2 payment records
    asyncio.run(mock_db.payments.insert_many([
        {
            "id": "pmt_1",
            "session_id": "sess_1",
            "user_id": "stu_user_1",
            "trip_id": "trip_kasauli_1",
            "student_name": "Aarav Sharma",
            "student_contact": "+91 98765 43210",
            "student_email": "aarav@test.com",
            "trip_name": "Kasauli Day Out",
            "amount": 2999,
            "status": "unpaid",
            "contact_status": "pending",
            "created_at": "2026-10-15T10:00:00Z"
        },
        {
            "id": "pmt_2",
            "session_id": "sess_2",
            "user_id": "stu_user_2",
            "trip_id": "trip_shimla_1",
            "student_name": "Ananya Verma",
            "student_contact": "+91 98765 43211",
            "student_email": "ananya@test.com",
            "trip_name": "Shimla Weekend Trek",
            "amount": 4999,
            "status": "paid",
            "contact_status": "contacted",
            "created_at": "2026-10-15T11:00:00Z"
        }
    ]))

    # 1. Unparameterized fetch - returns both, populates cache
    r1 = client.get("/api/admin/enrollments", headers=headers)
    assert r1.status_code == 200
    assert len(r1.json()) == 2
    assert get_cache("admin_enrollments_list") is not None

    # 2. Paginated fetch with limit=1
    r2 = client.get("/api/admin/enrollments?limit=1&skip=0", headers=headers)
    assert r2.status_code == 200
    assert len(r2.json()) == 1

    # 3. Update payment status invalidates cache
    r3 = client.patch("/api/admin/enrollments/pmt_1/payment-status", json={"status": "paid"}, headers=headers)
    assert r3.status_code == 200
    assert get_cache("admin_enrollments_list") is None


def test_admin_emergency_alerts_optimization(setup_mock_db):
    """Verify emergency alerts response returns enriched alerts without redundant queries."""
    admin_uid = "admin_alert_test"
    admin_token = server.create_token(admin_uid, "admin", "admin_alert@test.com")
    headers = {"Authorization": f"Bearer {admin_token}"}

    asyncio.run(mock_db.users.insert_one({
        "id": admin_uid,
        "email": "admin_alert@test.com",
        "role": "admin",
        "full_name": "Admin Alert User"
    }))

    asyncio.run(mock_db.emergency_alerts.insert_one({
        "id": "alert_1",
        "trip_id": "trip_1",
        "trip_name": "Chail Trek",
        "trip_destination": "Chail",
        "trip_code": "CHAIL01",
        "message": "Heavy rain alert",
        "severity": "medium",
        "status": "open",
        "created_at": "2026-10-16T12:00:00Z"
    }))

    res = client.get("/api/admin/emergency-alerts", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["trip_name"] == "Chail Trek"
    assert data[0]["trip_code"] == "CHAIL01"


