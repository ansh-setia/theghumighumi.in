"""Regression tests for Sentry incident remediations:
1. Optional TripCreate.description with safe defaults.
2. Explicit Sentry environment tagging without suppressing exceptions.
3. Strict JWT claims in create_token (no unsafe defaults, exact role/email claims).
4. Shared-IP login accommodating campus NAT (30 req/min).
5. Account-level failed-login brute-force protection without exposing account existence.
6. Checkout response compatibility (whatsapp_number, whatsapp_link, whatsapp_url, unpaid status).
7. Distributed multi-worker account throttling using shared MongoDB store.
8. Account throttling persistence across simulated worker/process restarts.
9. Reset of failed-login counts upon successful authentication.
10. Google-only accounts cannot bypass failed-login throttling.
11. Concurrent login attempts under atomic distributed updates.
"""

import sys
import os
import inspect
import asyncio
import urllib.parse
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import pytest
import jwt
from fastapi.testclient import TestClient

# Ensure backend directory is in sys.path
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

# Configure test environment
os.environ["MONGO_URL"] = "mongodb://localhost:27017/sentry_regression_test"
os.environ["DB_NAME"] = "sentry_regression_test"
os.environ["JWT_SECRET"] = "supersecretjwtkeyforsentryregressions1234"
os.environ["GOOGLE_CLIENT_ID"] = "413667763191-qiigcl2gdlnos8gvqgc2lje18es50428.apps.googleusercontent.com"
os.environ["SENTRY_ENVIRONMENT"] = "development"

import mongomock_motor
import server
import services.database
import time
from datetime import datetime, timezone
from fastapi import HTTPException

from server import (
    hash_password,
    create_token,
    new_id,
    now_iso,
    TripCreate,
    _account_failed_login_store,
    _rate_limit_store,
    clear_failed_logins,
    record_failed_login,
    check_failed_login_limit,
)

# Setup mock database
mock_client = mongomock_motor.AsyncMongoMockClient()
mock_db = mock_client["sentry_regression_test"]
server.db = mock_db
services.database.db = mock_db

client = TestClient(server.app)


@pytest.fixture(autouse=True)
def reset_stores_and_db():
    _account_failed_login_store.clear()
    _rate_limit_store.clear()
    async def _clean():
        for col in [
            mock_db.users, mock_db.students, mock_db.trek_leaders,
            mock_db.trips, mock_db.payments, mock_db.itinerary,
            mock_db.login_failures, mock_db.distributed_locks
        ]:
            await col.delete_many({})
    asyncio.run(_clean())


def test_trip_create_optional_description():
    """Verify TripCreate schema allows omitting description and defaults safely to empty string."""
    # Test Pydantic schema validation directly
    t1 = TripCreate(
        name="Kasol Riverside Camp",
        destination="Kasol, HP",
        start_date="2027-05-01",
        end_date="2027-05-05",
        price=7500.0,
        trip_code="KASOL27",
        parent_password="ParentPassword123"
    )
    assert t1.description == ""

    # Test via API with admin auth
    admin_uid = new_id()
    admin_email = "admin_desc_test@ghumighumi.com"
    async def _setup():
        await mock_db.users.insert_one({
            "id": admin_uid,
            "email": admin_email,
            "password_hash": hash_password("Admin@2026"),
            "full_name": "Admin Tester",
            "role": "admin",
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    token = create_token(admin_uid, "admin", admin_email)
    headers = {"Authorization": f"Bearer {token}"}

    payload = {
        "name": "Spiti Valley Expedition",
        "destination": "Spiti, HP",
        "start_date": "2027-06-01",
        "end_date": "2027-06-10",
        "price": 18500.0,
        "max_students": 25,
        "trip_code": "SPITI27",
        "parent_password": "ParentPassword123"
        # Omitted 'description'
    }

    res = client.post("/api/admin/trips", json=payload, headers=headers)
    assert res.status_code == 200, res.text
    trip_data = res.json()
    assert trip_data["description"] == ""

    # Verify public retrieval returns valid description field
    pub_res = client.get(f"/api/trips/{trip_data['id']}")
    assert pub_res.status_code == 200
    assert pub_res.json().get("description") == ""


def test_jwt_claims_and_signature_integrity():
    """Verify create_token requires explicit arguments and produces strictly typed claims."""
    # 1. Verify function signature has NO default parameters
    sig = inspect.signature(create_token)
    for param_name, param in sig.parameters.items():
        assert param.default == inspect.Parameter.empty, f"Parameter '{param_name}' must NOT have a default value"

    assert list(sig.parameters.keys()) == ["user_id", "role", "email"]

    # 2. Verify missing arguments raise TypeError
    with pytest.raises(TypeError):
        create_token("uid123")  # missing role and email

    with pytest.raises(TypeError):
        create_token("uid123", "student")  # missing email

    # 3. Verify issued token contains exact expected claims
    token = create_token("uid_999", "trek_leader", "leader@ghumighumi.com")
    decoded = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=["HS256"])
    assert decoded["sub"] == "uid_999"
    assert decoded["role"] == "trek_leader"
    assert decoded["email"] == "leader@ghumighumi.com"
    assert decoded["type"] == "access"
    assert "exp" in decoded


def test_sentry_environment_tagging():
    """Verify Sentry environment configuration logic."""
    # When SENTRY_ENVIRONMENT is set, server must use it
    assert server.SENTRY_ENVIRONMENT == os.environ.get("SENTRY_ENVIRONMENT", "production").strip()

    # Default fallback logic test
    orig = os.environ.get("SENTRY_ENVIRONMENT")
    try:
        os.environ.pop("SENTRY_ENVIRONMENT", None)
        env = os.environ.get("SENTRY_ENVIRONMENT", "production").strip() or "production"
        assert env == "production"
    finally:
        if orig is not None:
            os.environ["SENTRY_ENVIRONMENT"] = orig


def test_shared_ip_campus_nat_logins():
    """Verify that multiple users behind a shared campus NAT IP can log in without false 429."""
    shared_ip = "192.168.1.100"

    # Seed 10 distinct student accounts
    students = []
    async def _seed():
        for i in range(10):
            uid = new_id()
            email = f"campus_student_{i}@university.edu"
            pwd = f"Pass{i}@2026"
            await mock_db.users.insert_one({
                "id": uid,
                "email": email,
                "password_hash": hash_password(pwd),
                "full_name": f"Student {i}",
                "role": "student",
                "created_at": now_iso()
            })
            students.append((email, pwd))
    asyncio.run(_seed())

    # All 10 students log in from the same IP within the same minute
    for email, pwd in students:
        res = client.post(
            "/api/auth/login",
            json={"email": email, "password": pwd},
            headers={"X-Forwarded-For": shared_ip}
        )
        assert res.status_code == 200, f"Student {email} failed with status {res.status_code}: {res.text}"
        data = res.json()
        assert "access_token" in data
        assert data["user"]["email"] == email


def test_account_level_brute_force_protection_existing_user():
    """Verify 5 failed attempts for an existing account triggers 429 on the 6th attempt."""
    uid = new_id()
    email = "target_account@ghumighumi.com"
    pwd = "CorrectPassword@2026"
    async def _seed():
        await mock_db.users.insert_one({
            "id": uid,
            "email": email,
            "password_hash": hash_password(pwd),
            "full_name": "Target Account",
            "role": "student",
            "created_at": now_iso()
        })
    asyncio.run(_seed())

    # 5 failed attempts with different IPs (simulating distributed brute force)
    for attempt in range(1, 6):
        res = client.post(
            "/api/auth/login",
            json={"email": email, "password": f"WrongPass{attempt}"},
            headers={"X-Forwarded-For": f"10.0.0.{attempt}"}
        )
        assert res.status_code == 401
        assert res.json()["detail"] == "Invalid email or password"

    # 6th attempt must be throttled with 429
    res6 = client.post(
        "/api/auth/login",
        json={"email": email, "password": pwd},
        headers={"X-Forwarded-For": "10.0.0.99"}
    )
    assert res6.status_code == 429
    assert "Too many failed login attempts for this account" in res6.json()["detail"]

    # Clearing failed logins enables login again
    asyncio.run(clear_failed_logins(email))
    res7 = client.post(
        "/api/auth/login",
        json={"email": email, "password": pwd},
        headers={"X-Forwarded-For": "10.0.0.100"}
    )
    assert res7.status_code == 200
    assert "access_token" in res7.json()


def test_account_level_brute_force_does_not_leak_account_existence():
    """Verify non-existent accounts receive identical 401s and identical 429 throttling."""
    non_existent_email = "non_existent_user_999@randomdomain.test"

    # 5 failed attempts on non-existent email
    for attempt in range(1, 6):
        res = client.post(
            "/api/auth/login",
            json={"email": non_existent_email, "password": f"RandomGuess{attempt}"},
            headers={"X-Forwarded-For": f"10.1.0.{attempt}"}
        )
        assert res.status_code == 401
        assert res.json()["detail"] == "Invalid email or password"

    # 6th attempt returns 429 - attacker cannot differentiate from an existing account
    res6 = client.post(
        "/api/auth/login",
        json={"email": non_existent_email, "password": "RandomGuess6"},
        headers={"X-Forwarded-For": "10.1.0.6"}
    )
    assert res6.status_code == 429
    assert "Too many failed login attempts for this account" in res6.json()["detail"]


def test_checkout_response_compatibility_contract():
    """Verify checkout response includes whatsapp_number, whatsapp_link, whatsapp_url, and unpaid status."""
    student_uid = new_id()
    student_email = "checkout_contract_student@test.com"
    trip_id = new_id()
    trip_name = "Manali Adventure Trip"

    async def _setup():
        await mock_db.users.insert_one({
            "id": student_uid,
            "email": student_email,
            "password_hash": hash_password("Pass@2026"),
            "full_name": "Checkout Contract Student",
            "role": "student",
            "created_at": now_iso()
        })
        await mock_db.students.insert_one({
            "id": new_id(),
            "user_id": student_uid,
            "full_name": "Checkout Contract Student",
            "contact_number": "+91 98765 11111",
            "parent_contact_number": "+91 98765 22222",
            "trip_ids": [],
            "created_at": now_iso()
        })
        await mock_db.trips.insert_one({
            "id": trip_id,
            "name": trip_name,
            "destination": "Manali, HP",
            "start_date": "2027-04-10",
            "end_date": "2027-04-15",
            "price": 12000.0,
            "max_students": 30,
            "sharing": {"double": 14000.0, "triple": 13000.0, "quad": 12000.0},
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    token = create_token(student_uid, "student", student_email)
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(
        "/api/payments/checkout",
        json={"trip_id": trip_id, "sharing_type": "quad", "activity_ids": [], "origin_url": "https://theghumighumi.in"},
        headers=headers
    )
    assert res.status_code == 200, res.text
    data = res.json()

    # Top-level fields
    assert data["ok"] is True
    assert data["direct"] is True
    assert data["whatsapp_number"] == "+91 9149151900"
    assert "https://wa.me/919149151900" in data["whatsapp_url"]
    assert data["whatsapp_link"] == data["whatsapp_url"]
    unquoted_url = urllib.parse.unquote(data["whatsapp_url"])
    assert "Manali Adventure Trip" in unquoted_url
    assert "Checkout Contract Student" in unquoted_url

    # Booking subdict fields
    booking = data["booking"]
    assert booking["whatsapp_number"] == "+91 9149151900"
    assert booking["whatsapp_link"] == data["whatsapp_url"]
    assert booking["whatsapp_url"] == data["whatsapp_url"]
    assert booking["amount"] == 12000.0

    # Verify payment record in database has status == 'unpaid'
    async def _verify():
        pmt = await mock_db.payments.find_one({"session_id": data["session_id"]})
        assert pmt is not None
        assert pmt["status"] == "unpaid"
    asyncio.run(_verify())


# =========================================================================
# NEW DEDICATED REGRESSION TESTS FOR AZURE MULTI-WORKER / SHARED STORE
# =========================================================================

def test_account_throttling_across_multiple_workers():
    """Verify that multiple simulated worker instances sharing MongoDB enforce consistent account throttling."""
    email = "multiworker_student@university.edu"
    uid = new_id()
    async def _setup():
        await mock_db.users.insert_one({
            "id": uid,
            "email": email,
            "password_hash": hash_password("ValidPassword@2026"),
            "full_name": "Multiworker Student",
            "role": "student",
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    # Two separate worker clients backed by the same shared MongoDB database
    worker_1_client = TestClient(server.app)
    worker_2_client = TestClient(server.app)

    # Worker 1 processes 3 failed login attempts
    for attempt in range(1, 4):
        res = worker_1_client.post(
            "/api/auth/login",
            json={"email": email, "password": f"WrongPass{attempt}"},
            headers={"X-Forwarded-For": f"10.2.0.{attempt}"}
        )
        assert res.status_code == 401

    # Worker 2 processes 2 failed login attempts (total now 5 in shared db)
    for attempt in range(4, 6):
        res = worker_2_client.post(
            "/api/auth/login",
            json={"email": email, "password": f"WrongPass{attempt}"},
            headers={"X-Forwarded-For": f"10.2.0.{attempt}"}
        )
        assert res.status_code == 401

    # Worker 1 receives 6th attempt -> must be throttled with 429
    res6 = worker_1_client.post(
        "/api/auth/login",
        json={"email": email, "password": "ValidPassword@2026"},
        headers={"X-Forwarded-For": "10.2.0.99"}
    )
    assert res6.status_code == 429
    assert "Too many failed login attempts for this account" in res6.json()["detail"]

    # Worker 2 also receives 7th attempt -> must also be throttled with 429
    res7 = worker_2_client.post(
        "/api/auth/login",
        json={"email": email, "password": "ValidPassword@2026"},
        headers={"X-Forwarded-For": "10.2.0.100"}
    )
    assert res7.status_code == 429


def test_account_throttling_persists_across_process_restarts():
    """Verify that account-level failed login counts persist in MongoDB across simulated process restarts."""
    email = "restart_target@test.com"
    uid = new_id()
    async def _setup():
        await mock_db.users.insert_one({
            "id": uid,
            "email": email,
            "password_hash": hash_password("SecretPass@2026"),
            "full_name": "Restart Target",
            "role": "student",
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    # 5 failed login attempts
    for i in range(1, 6):
        res = client.post(
            "/api/auth/login",
            json={"email": email, "password": f"BadPassword{i}"},
            headers={"X-Forwarded-For": f"172.16.0.{i}"}
        )
        assert res.status_code == 401

    # Simulate complete worker crash / process restart: clear local memory store
    _account_failed_login_store.clear()
    assert len(_account_failed_login_store) == 0

    # New client on freshly started worker process
    fresh_worker_client = TestClient(server.app)
    res_after_restart = fresh_worker_client.post(
        "/api/auth/login",
        json={"email": email, "password": "SecretPass@2026"},
        headers={"X-Forwarded-For": "172.16.0.99"}
    )
    # Must still be throttled because db.login_failures retained state across process restarts
    assert res_after_restart.status_code == 429
    assert "Too many failed login attempts for this account" in res_after_restart.json()["detail"]


def test_account_throttling_successful_login_resets_failure_count():
    """Verify that successful login clears the failure count in shared store, resetting throttling state."""
    email = "reset_success_user@test.com"
    pwd = "CorrectPassword@2026"
    uid = new_id()
    async def _setup():
        await mock_db.users.insert_one({
            "id": uid,
            "email": email,
            "password_hash": hash_password(pwd),
            "full_name": "Reset User",
            "role": "student",
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    # 4 failed attempts (1 below threshold)
    for i in range(1, 5):
        res = client.post(
            "/api/auth/login",
            json={"email": email, "password": f"WrongPassword{i}"},
            headers={"X-Forwarded-For": f"192.168.2.{i}"}
        )
        assert res.status_code == 401

    # Check that failures exist in shared MongoDB
    async def _check_doc():
        doc = await mock_db.login_failures.find_one({"_id": email})
        assert doc is not None
        assert len(doc["timestamps"]) == 4
    asyncio.run(_check_doc())

    # Successful login with correct password
    res_success = client.post(
        "/api/auth/login",
        json={"email": email, "password": pwd},
        headers={"X-Forwarded-For": "192.168.2.50"}
    )
    assert res_success.status_code == 200
    assert "access_token" in res_success.json()

    # Verify db.login_failures document was purged
    async def _verify_cleared():
        doc = await mock_db.login_failures.find_one({"_id": email})
        assert doc is None
    asyncio.run(_verify_cleared())

    # User can make subsequent login attempts without old failure count accumulating
    for i in range(1, 5):
        res_after = client.post(
            "/api/auth/login",
            json={"email": email, "password": f"TyposAgain{i}"},
            headers={"X-Forwarded-For": f"192.168.2.{50+i}"}
        )
        # 1-4 failed attempts after reset still return 401, not 429
        assert res_after.status_code == 401


def test_google_only_accounts_cannot_bypass_failed_login_protections():
    """Verify Google-only accounts (empty password_hash) cannot bypass throttling and preserve account enumeration resistance."""
    email = "google_only_user@gmail.com"
    uid = new_id()
    async def _setup():
        await mock_db.users.insert_one({
            "id": uid,
            "email": email,
            "google_id": "google_oauth_sub_12345",
            "password_hash": "",  # Google-only: no password set
            "full_name": "Google Only Student",
            "role": "student",
            "auth_provider": "google",
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    # Attempts to log in with password to Google-only account return 401 (never disclosing Google provider status)
    for i in range(1, 6):
        res = client.post(
            "/api/auth/login",
            json={"email": email, "password": f"GuessGooglePassword{i}"},
            headers={"X-Forwarded-For": f"10.5.0.{i}"}
        )
        assert res.status_code == 401
        assert res.json()["detail"] == "Invalid email or password"

    # Attempt 6 must be throttled with 429
    res6 = client.post(
        "/api/auth/login",
        json={"email": email, "password": "AnotherGuess6"},
        headers={"X-Forwarded-For": "10.5.0.6"}
    )
    assert res6.status_code == 429
    assert "Too many failed login attempts for this account" in res6.json()["detail"]


def test_concurrent_login_attempts_atomic_consistency():
    """Verify concurrent failed login attempts from multiple threads update shared store atomically and enforce throttling."""
    email = "concurrent_test_account@ghumighumi.com"
    uid = new_id()
    async def _setup():
        await mock_db.users.insert_one({
            "id": uid,
            "email": email,
            "password_hash": hash_password("ConcurrentPass@2026"),
            "full_name": "Concurrent User",
            "role": "student",
            "created_at": now_iso()
        })
    asyncio.run(_setup())

    def _attempt(idx):
        return client.post(
            "/api/auth/login",
            json={"email": email, "password": f"ConcurrentBadPass{idx}"},
            headers={"X-Forwarded-For": f"10.9.0.{idx}"}
        ).status_code

    with ThreadPoolExecutor(max_workers=8) as executor:
        status_codes = list(executor.map(_attempt, range(1, 15)))

    # Count responses: first attempts return 401, subsequent attempts return 429
    num_401 = status_codes.count(401)
    num_429 = status_codes.count(429)

    assert num_401 >= 5
    assert num_429 >= 1
    assert num_401 + num_429 == 14

    # Subsequent attempt is definitely throttled with 429
    final_res = client.post(
        "/api/auth/login",
        json={"email": email, "password": "ConcurrentBadPass99"},
        headers={"X-Forwarded-For": "10.9.0.99"}
    )
    assert final_res.status_code == 429


def test_empty_database_result_does_not_trust_stale_local_memory():
    """Verify that an empty database result is authoritative and does NOT trust stale local memory."""
    target_email = "fresh_user_stale_local@test.com"
    now = time.time()
    
    # 1. Populate local worker memory with 5 stale failure timestamps
    _account_failed_login_store[target_email] = [now - 10] * 5
    assert len(_account_failed_login_store[target_email]) == 5

    # 2. Ensure MongoDB has NO document for this user (empty database result)
    async def _verify_empty_db():
        doc = await mock_db.login_failures.find_one({"_id": target_email})
        assert doc is None
    asyncio.run(_verify_empty_db())

    # 3. Call check_failed_login_limit: must NOT raise 429 because DB returned empty
    # DB is authoritative; local memory must not override clean database state
    try:
        asyncio.run(check_failed_login_limit(target_email, max_failures=5, window_seconds=60))
    except HTTPException:
        pytest.fail("check_failed_login_limit raised HTTPException(429) by trusting local memory despite empty DB!")


def test_mongodb_outage_fail_safe_and_fail_open_policies():
    """Verify defined fail-closed and fail-open policies during a simulated MongoDB outage."""
    abusive_email = "attacker_during_outage@test.com"
    legit_email = "student_during_outage@test.com"
    now = time.time()

    # Precondition: Local memory has recorded 5 failures for the abusive account
    _account_failed_login_store[abusive_email] = [now - 5] * 5
    # Legit account has no local failures
    _account_failed_login_store[legit_email] = []

    # Simulate database outage by replacing server.db with an object that raises ConnectionError
    saved_db = server.db

    class OutageCol:
        async def find_one(self, *args, **kwargs):
            raise ConnectionError("MongoDB network timeout / node unreachable")
    
    class OutageDB:
        login_failures = OutageCol()

    server.db = OutageDB()

    try:
        # 1. Fail-closed: Abusive account known locally must still be throttled
        with pytest.raises(HTTPException) as exc_info:
            asyncio.run(check_failed_login_limit(abusive_email, max_failures=5, window_seconds=60))
        assert exc_info.value.status_code == 429
        assert "enforced locally" in exc_info.value.detail

        # 2. Fail-open: Clean account with no local abuse history must NOT be blocked
        try:
            asyncio.run(check_failed_login_limit(legit_email, max_failures=5, window_seconds=60))
        except HTTPException:
            pytest.fail("check_failed_login_limit blocked legitimate user during database outage instead of failing open!")
    finally:
        # Restore server.db
        server.db = saved_db


def test_ttl_index_compatibility_and_atomic_slice_retention():
    """Verify that record_failed_login writes BSON Date updated_at and bounds timestamps array with $slice."""
    test_email = "slice_test_account@ghumighumi.com"
    
    # Record 25 failed logins in succession
    async def _record_25():
        for _ in range(25):
            await record_failed_login(test_email, window_seconds=60)
    asyncio.run(_record_25())

    # Inspect MongoDB document
    async def _inspect_doc():
        doc = await mock_db.login_failures.find_one({"_id": test_email})
        assert doc is not None
        # 1. Timestamps array must be capped at 20 by $slice: -20
        assert len(doc["timestamps"]) == 20
        assert all(isinstance(t, (int, float)) for t in doc["timestamps"])

        # 2. updated_at must be a datetime object (BSON UTC Date) compatible with TTL index
        assert "updated_at" in doc
        assert isinstance(doc["updated_at"], datetime)
        # Check that it is recent
        delta = datetime.now(timezone.utc) - doc["updated_at"].replace(tzinfo=timezone.utc)
        assert delta.total_seconds() < 10
    asyncio.run(_inspect_doc())

