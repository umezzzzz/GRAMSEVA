import io
import os
import sys
import tempfile
import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.seed import seed_database


@pytest.fixture()
def client():
    tmp_uploads = tempfile.mkdtemp()

    class LocalTestConfig(TestConfig):
        UPLOAD_FOLDER = tmp_uploads

    app = create_app(LocalTestConfig)
    with app.app_context():
        db.create_all()
        seed_database()
        yield app.test_client()
        db.session.remove()
        db.drop_all()


def login_as(client, email, password="GramSeva@2026"):
    resp = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["access_token"]


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


def test_health_and_catalog(client):
    h = client.get("/api/v1/health")
    assert h.status_code == 200
    assert h.get_json()["status"] == "ok"

    cats = client.get("/api/v1/categories")
    assert cats.status_code == 200
    assert len(cats.get_json()["categories"]) >= 6

    depts = client.get("/api/v1/departments")
    assert depts.status_code == 200
    assert len(depts.get_json()["departments"]) >= 6


def test_registration_validation_and_duplicate_prevention(client):
    # Missing consent
    r1 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Citizen",
            "email": "newcitizen@example.com",
            "password": "Password123",
            "consent_accepted": False,
        },
    )
    assert r1.status_code == 400

    # Valid registration
    r2 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Citizen",
            "email": "newcitizen@example.com",
            "phone": "9900112233",
            "password": "Password123",
            "village": "Neerumarga",
            "consent_accepted": True,
        },
    )
    assert r2.status_code == 201
    assert r2.get_json()["user"]["role"] == "CITIZEN"

    # Duplicate email
    r3 = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Citizen 2",
            "email": "newcitizen@example.com",
            "password": "Password123",
            "consent_accepted": True,
        },
    )
    assert r3.status_code == 409


def test_complaint_lifecycle_and_idempotency(client):
    citizen_token = login_as(client, "citizen@gramseva.demo")
    volunteer_token = login_as(client, "volunteer@gramseva.demo")
    official_token = login_as(client, "official.water@gramseva.demo")

    # Create complaint with idempotency key
    payload = {
        "title": "Streetlight broken near Panchayat Bhavan",
        "description": "The pole light at the main entrance has not been working for three days.",
        "category_id": 2,
        "village": "Neerumarga",
        "address": "Main Entrance, Ward 2",
        "priority": "HIGH",
        "idempotency_key": "idem-key-12345",
    }
    c1 = client.post("/api/v1/complaints", json=payload, headers=auth_headers(citizen_token))
    assert c1.status_code == 201
    cid = c1.get_json()["complaint"]["id"]
    ref = c1.get_json()["complaint"]["reference_id"]

    # Duplicate press with same idempotency_key returns existing complaint
    c2 = client.post("/api/v1/complaints", json=payload, headers=auth_headers(citizen_token))
    assert c2.status_code == 200
    assert c2.get_json()["duplicate_prevented"] is True
    assert c2.get_json()["complaint"]["id"] == cid

    # Public tracking works by reference ID
    track = client.get(f"/api/v1/complaints/track/{ref}")
    assert track.status_code == 200
    assert track.get_json()["complaint"]["reference_id"] == ref

    # Volunteer moves to UNDER_REVIEW and assigns to Water Dept / Official
    st1 = client.patch(
        f"/api/v1/complaints/{cid}/status",
        json={"status": "UNDER_REVIEW", "remarks": "Verified at ward level."},
        headers=auth_headers(volunteer_token),
    )
    assert st1.status_code == 200

    # Assign to department & official
    official_me = client.get("/api/v1/auth/me", headers=auth_headers(official_token)).get_json()["user"]["id"]
    asg = client.post(
        f"/api/v1/complaints/{cid}/assign",
        json={"department_id": 1, "official_id": official_me, "notes": "Forwarding to Water/Electrical"},
        headers=auth_headers(volunteer_token),
    )
    assert asg.status_code == 200
    assert asg.get_json()["complaint"]["status"] == "ASSIGNED"

    # Official resolves complaint
    st2 = client.patch(
        f"/api/v1/complaints/{cid}/status",
        json={"status": "RESOLVED", "remarks": "Replaced damaged fixture and tested."},
        headers=auth_headers(official_token),
    )
    assert st2.status_code == 200
    assert st2.get_json()["complaint"]["status"] == "RESOLVED"

    # Citizen reopens resolved complaint
    st3 = client.patch(
        f"/api/v1/complaints/{cid}/status",
        json={"status": "REOPENED", "remarks": "Light flickered off again last night."},
        headers=auth_headers(citizen_token),
    )
    assert st3.status_code == 200
    assert st3.get_json()["complaint"]["status"] == "REOPENED"
    assert len(st3.get_json()["complaint"]["status_history"]) >= 4


def test_rbac_and_cross_user_isolation(client):
    # Register a second citizen
    r = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Citizen Two",
            "email": "citizen2@example.com",
            "password": "Password123",
            "consent_accepted": True,
        },
    )
    c2_token = r.get_json()["access_token"]
    c1_token = login_as(client, "citizen@gramseva.demo")
    admin_token = login_as(client, "admin@gramseva.demo")

    # Citizen 1 creates a private complaint
    res = client.post(
        "/api/v1/complaints",
        json={
            "title": "Private water meter issue",
            "description": "Water meter connection leaking at house #12.",
            "category_id": 1,
            "village": "Neerumarga",
            "address": "House 12, Ward 2",
        },
        headers=auth_headers(c1_token),
    )
    cid = res.get_json()["complaint"]["id"]

    # Citizen 2 cannot view Citizen 1's complaint
    forbidden_view = client.get(f"/api/v1/complaints/{cid}", headers=auth_headers(c2_token))
    assert forbidden_view.status_code == 403

    # Citizen 2 cannot access admin dashboard user list or create departments
    assert client.get("/api/v1/admin/users", headers=auth_headers(c2_token)).status_code == 403
    assert client.post("/api/v1/departments", json={"code": "HACK", "name_en": "Hack"}, headers=auth_headers(c2_token)).status_code == 403

    # Upload attachment as Citizen 1
    up = client.post(
        f"/api/v1/complaints/{cid}/attachments",
        data={"file": (io.BytesIO(b"\x89PNG\r\n\x1a\nfake"), "evidence.png")},
        content_type="multipart/form-data",
        headers=auth_headers(c1_token),
    )
    assert up.status_code == 201
    att_url = up.get_json()["attachment"]["url"]

    # Citizen 2 cannot download Citizen 1's evidence
    assert client.get(att_url, headers=auth_headers(c2_token)).status_code == 403
    # Citizen 1 and Admin can download it
    assert client.get(att_url, headers=auth_headers(c1_token)).status_code == 200
    assert client.get(att_url, headers=auth_headers(admin_token)).status_code == 200


def test_end_to_end_citizen_to_resolution_workflow(client):
    """Verify full E2E flow: Registration -> Login -> Submission -> Volunteer Review -> Dept Assignment -> Official Resolution -> Citizen Tracking."""
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "E2E Villager",
            "email": "e2e.villager@example.com",
            "password": "Password123",
            "village": "Neerumarga",
            "ward": "Ward 1",
            "consent_accepted": True,
        },
    )
    assert reg.status_code == 201

    citizen_token = login_as(client, "e2e.villager@example.com", "Password123")
    volunteer_token = login_as(client, "volunteer@gramseva.demo")
    official_token = login_as(client, "official.water@gramseva.demo")
    admin_token = login_as(client, "admin@gramseva.demo")

    # Submit complaint
    sub = client.post(
        "/api/v1/complaints",
        json={
            "title": "Drinking water tap dry in Ward 1",
            "description": "No water supply for 48 hours on the main Ward 1 line.",
            "category_id": 1,
            "village": "Neerumarga",
            "address": "Main Road, Ward 1",
            "priority": "HIGH",
        },
        headers=auth_headers(citizen_token),
    )
    assert sub.status_code == 201
    cid = sub.get_json()["complaint"]["id"]
    ref = sub.get_json()["complaint"]["reference_id"]

    # Volunteer reviews
    rev = client.patch(
        f"/api/v1/complaints/{cid}/status",
        json={"status": "UNDER_REVIEW", "remarks": "Field check completed by volunteer."},
        headers=auth_headers(volunteer_token),
    )
    assert rev.status_code == 200

    # Department assignment
    official_id = client.get("/api/v1/auth/me", headers=auth_headers(official_token)).get_json()["user"]["id"]
    asg = client.post(
        f"/api/v1/complaints/{cid}/assign",
        json={"department_id": 1, "official_id": official_id, "notes": "Urgent valve check"},
        headers=auth_headers(volunteer_token),
    )
    assert asg.status_code == 200
    assert asg.get_json()["complaint"]["status"] == "ASSIGNED"

    # Official marks IN_PROGRESS then RESOLVED
    inp = client.patch(
        f"/api/v1/complaints/{cid}/status",
        json={"status": "IN_PROGRESS", "remarks": "Repair team dispatched."},
        headers=auth_headers(official_token),
    )
    assert inp.status_code == 200

    res = client.patch(
        f"/api/v1/complaints/{cid}/status",
        json={"status": "RESOLVED", "remarks": "Gate valve replaced and supply restored."},
        headers=auth_headers(official_token),
    )
    assert res.status_code == 200

    # Citizen tracks & sees full history + notification
    trk = client.get(f"/api/v1/complaints/track/{ref}", headers=auth_headers(citizen_token))
    assert trk.status_code == 200
    detail = trk.get_json()["complaint"]
    assert detail["status"] == "RESOLVED"
    assert len(detail["status_history"]) == 5

    notifs = client.get("/api/v1/notifications", headers=auth_headers(citizen_token))
    assert notifs.status_code == 200
    assert notifs.get_json()["unread_count"] >= 1

    # Admin dashboard reflects persisted record
    dash = client.get("/api/v1/admin/dashboard", headers=auth_headers(admin_token))
    assert dash.status_code == 200
    assert dash.get_json()["summary"]["resolved"] >= 2

