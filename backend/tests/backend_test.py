"""Backend API tests for ticket platform"""
import os
import pytest
import requests
import uuid

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://quick-ticket-pay-2.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@ticketplatform.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin@123")


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert data["role"] == "admin"
    return s


@pytest.fixture(scope="module")
def user_session():
    s = requests.Session()
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    r = s.post(f"{API}/auth/register", json={"name": "Test User", "email": email, "password": "Password@123"})
    assert r.status_code == 200, f"Register failed: {r.text}"
    s.test_email = email
    return s


# ===== Auth tests =====
class TestAuth:
    def test_admin_login(self, admin_session):
        r = admin_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["role"] == "admin"

    def test_invalid_login(self):
        r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrong"})
        assert r.status_code == 401

    def test_register_duplicate(self, user_session):
        r = requests.post(f"{API}/auth/register",
                          json={"name": "X", "email": user_session.test_email, "password": "Password@123"})
        assert r.status_code == 400

    def test_me_unauthenticated(self):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401


# ===== Event tests =====
created_event_id = {"id": None}


class TestEvents:
    def test_create_event_requires_admin(self, user_session):
        payload = _event_payload()
        r = user_session.post(f"{API}/events", json=payload)
        assert r.status_code == 403

    def test_admin_create_event(self, admin_session):
        payload = _event_payload()
        r = admin_session.post(f"{API}/events", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["title"] == payload["title"]
        assert "id" in data
        created_event_id["id"] = data["id"]

    def test_list_events_public(self):
        r = requests.get(f"{API}/events")
        assert r.status_code == 200
        events = r.json()
        assert isinstance(events, list)
        assert any(e["id"] == created_event_id["id"] for e in events)

    def test_get_event_detail(self):
        eid = created_event_id["id"]
        r = requests.get(f"{API}/events/{eid}")
        assert r.status_code == 200
        data = r.json()
        assert data["id"] == eid
        # _id should NOT leak
        assert "_id" not in data, "MongoDB _id leaked in event detail response"
        assert "seats" in data, "Seats not returned for event detail (needed for seat map)"


# ===== Booking tests =====
class TestBookings:
    def test_guest_booking_creates_razorpay_order(self):
        eid = created_event_id["id"]
        ev = requests.get(f"{API}/events/{eid}").json()
        seat = next(s for s in ev["seats"] if s["status"] == "available")
        payload = {
            "event_id": eid,
            "seats": [{"row": seat["row"], "number": seat["number"], "type": seat["type"]}],
            "ticket_type": seat["type"],
            "guest_name": "Guest Tester",
            "guest_email": "guest@example.com",
        }
        r = requests.post(f"{API}/bookings/create", json=payload)
        assert r.status_code == 200, f"Guest booking failed: {r.status_code} {r.text}"
        data = r.json()
        assert "razorpay_order_id" in data
        assert data["razorpay_order_id"].startswith("order_")
        assert "razorpay_key_id" in data
        assert data["amount"] > 0

    def test_guest_booking_missing_info_fails(self):
        eid = created_event_id["id"]
        ev = requests.get(f"{API}/events/{eid}").json()
        seat = next(s for s in ev["seats"] if s["status"] == "available")
        payload = {
            "event_id": eid,
            "seats": [{"row": seat["row"], "number": seat["number"], "type": seat["type"]}],
            "ticket_type": seat["type"],
        }
        r = requests.post(f"{API}/bookings/create", json=payload)
        assert r.status_code == 400

    def test_user_booking_with_auth(self, user_session):
        eid = created_event_id["id"]
        ev = requests.get(f"{API}/events/{eid}").json()
        seats = [s for s in ev["seats"] if s["status"] == "available"][:1]
        payload = {
            "event_id": eid,
            "seats": [{"row": s["row"], "number": s["number"], "type": s["type"]} for s in seats],
            "ticket_type": seats[0]["type"],
        }
        r = user_session.post(f"{API}/bookings/create", json=payload)
        assert r.status_code == 200, f"User booking failed: {r.status_code} {r.text}"

    def test_my_bookings_auth_required(self):
        r = requests.get(f"{API}/bookings/my-bookings")
        assert r.status_code == 401

    def test_my_bookings_authenticated(self, user_session):
        r = user_session.get(f"{API}/bookings/my-bookings")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_bookings(self, admin_session):
        r = admin_session.get(f"{API}/admin/bookings")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

# ===== Booking detail (confirmation page) tests =====
created_booking_id = {"id": None}


class TestBookingDetail:
    def test_create_booking_and_get_detail(self):
        # Create a guest booking to get a booking_id
        eid = created_event_id["id"]
        ev = requests.get(f"{API}/events/{eid}").json()
        seat = next(s for s in ev["seats"] if s["status"] == "available")
        payload = {
            "event_id": eid,
            "seats": [{"row": seat["row"], "number": seat["number"], "type": seat["type"]}],
            "ticket_type": seat["type"],
            "guest_name": "Detail Tester",
            "guest_email": "detail@example.com",
        }
        r = requests.post(f"{API}/bookings/create", json=payload)
        assert r.status_code == 200, r.text
        created_booking_id["id"] = r.json()["booking_id"]

        # Get booking detail (no auth required for confirmation page)
        r = requests.get(f"{API}/bookings/{created_booking_id['id']}")
        assert r.status_code == 200, f"Get booking detail failed: {r.text}"
        data = r.json()
        assert data["id"] == created_booking_id["id"]
        assert "_id" not in data, "MongoDB _id leaked in booking detail response"
        assert data["event_id"] == eid
        assert data["event_title"] == ev["title"]
        assert data["guest_name"] == "Detail Tester"
        assert data["payment_status"] == "pending"
        assert "seats" in data and isinstance(data["seats"], list)
        assert data["total_amount"] > 0

    def test_get_booking_detail_invalid_id(self):
        # Valid ObjectId format but non-existent
        r = requests.get(f"{API}/bookings/000000000000000000000000")
        assert r.status_code == 404

    def test_seats_marked_reserved_after_booking(self):
        # After bookings created above, those seats should be 'reserved'
        eid = created_event_id["id"]
        ev = requests.get(f"{API}/events/{eid}").json()
        reserved = [s for s in ev["seats"] if s["status"] == "reserved"]
        assert len(reserved) >= 1, "No seats marked reserved after booking creation"


# ===== Volunteer tests =====
class TestVolunteers:
    def test_submit_volunteer_no_auth(self):
        eid = created_event_id["id"]
        payload = {
            "event_id": eid,
            "name": "TEST Volunteer",
            "email": "vol@example.com",
            "phone": "+919999999999",
            "motivation": "I want to help",
            "availability": "Weekends",
            "skills": "Event management",
        }
        r = requests.post(f"{API}/volunteers", json=payload)
        assert r.status_code == 200, f"Volunteer submit failed: {r.status_code} {r.text}"
        data = r.json()
        assert "id" in data
        assert isinstance(data["id"], str)

    def test_submit_volunteer_invalid_event(self):
        payload = {
            "event_id": "000000000000000000000000",
            "name": "TEST Volunteer",
            "email": "vol2@example.com",
            "phone": "+919999999999",
            "motivation": "Help",
            "availability": "Weekends",
            "skills": "Skills",
        }
        r = requests.post(f"{API}/volunteers", json=payload)
        assert r.status_code == 404

    def test_admin_list_volunteers(self, admin_session):
        r = admin_session.get(f"{API}/admin/volunteers")
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1
        v = data[0]
        assert "_id" not in v, "MongoDB _id leaked in volunteer response"
        assert "id" in v and "name" in v and "email" in v and "event_id" in v
        assert "event_title" in v
        assert "status" in v

    def test_admin_volunteers_requires_admin(self, user_session):
        r = user_session.get(f"{API}/admin/volunteers")
        assert r.status_code == 403

    def test_admin_volunteers_requires_auth(self):
        r = requests.get(f"{API}/admin/volunteers")
        assert r.status_code == 401



def _event_payload():
    return {
        "title": f"TEST Event {uuid.uuid4().hex[:6]}",
        "description": "Test description",
        "date": "2026-06-15",
        "time": "19:00",
        "venue": "Test Venue",
        "image_url": "https://example.com/img.jpg",
        "ticket_types": [
            {"name": "VIP", "price": 5000, "color": "#FFD700", "available_count": 10},
            {"name": "Regular", "price": 2000, "color": "#00BFFF", "available_count": 20},
            {"name": "Economy", "price": 1000, "color": "#90EE90", "available_count": 30},
        ],
        "total_seats": 60,
        "rows": 6,
        "seats_per_row": 10,
    }
