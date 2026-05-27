from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import bcrypt
import jwt
import json
import razorpay
import secrets
import hmac
import hashlib

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Razorpay client
razorpay_client = razorpay.Client(auth=(os.environ['RAZORPAY_KEY_ID'], os.environ['RAZORPAY_KEY_SECRET']))

app = FastAPI()
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"

# Password hashing utilities
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# JWT utilities
def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# Get current user dependency
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user["id"] = user["_id"]
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(request: Request) -> dict:
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Pydantic Models
class RegisterInput(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: str

class TicketTypeModel(BaseModel):
    name: str
    price: int
    color: str
    available_count: int

class SeatModel(BaseModel):
    row: str
    number: int
    type: str
    status: str = "available"

class EventInput(BaseModel):
    title: str
    description: str
    date: str
    time: str
    venue: str
    image_url: str
    ticket_types: List[TicketTypeModel]
    total_seats: int
    rows: int
    seats_per_row: int

class EventResponse(BaseModel):
    id: str
    title: str
    description: str
    date: str
    time: str
    venue: str
    image_url: str
    ticket_types: List[TicketTypeModel]
    total_seats: int
    rows: int
    seats_per_row: int
    created_at: str

class BookingInput(BaseModel):
    event_id: str
    seats: List[Dict[str, Any]]
    ticket_type: str
    guest_name: Optional[str] = None
    guest_email: Optional[EmailStr] = None

class BookingResponse(BaseModel):
    id: str
    event_id: str
    event_title: str
    user_id: Optional[str]
    guest_name: Optional[str]
    guest_email: Optional[str]
    seats: List[Dict[str, Any]]
    ticket_type: str
    total_amount: int
    payment_status: str
    razorpay_order_id: str
    created_at: str

class PaymentVerifyInput(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    booking_id: str

# AUTH ENDPOINTS
@api_router.post("/auth/register")
async def register(input: RegisterInput, response: Response):
    email = input.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = hash_password(input.password)
    user_doc = {
        "name": input.name,
        "email": email,
        "password_hash": hashed,
        "role": "user",
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return {
        "id": user_id,
        "name": input.name,
        "email": email,
        "role": "user",
        "created_at": user_doc["created_at"].isoformat()
    }

@api_router.post("/auth/login")
async def login(input: LoginInput, response: Response, request: Request):
    email = input.email.lower()
    ip = request.client.host
    identifier = f"{ip}:{email}"
    
    # Check brute force
    attempt_doc = await db.login_attempts.find_one({"identifier": identifier})
    if attempt_doc and attempt_doc.get("locked_until"):
        if datetime.now(timezone.utc) < attempt_doc["locked_until"]:
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")
    
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(input.password, user["password_hash"]):
        # Increment failed attempts
        if attempt_doc:
            failed_count = attempt_doc.get("failed_count", 0) + 1
            update_data = {"failed_count": failed_count}
            if failed_count >= 5:
                update_data["locked_until"] = datetime.now(timezone.utc) + timedelta(minutes=15)
            await db.login_attempts.update_one({"identifier": identifier}, {"$set": update_data})
        else:
            await db.login_attempts.insert_one({"identifier": identifier, "failed_count": 1})
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Clear failed attempts
    await db.login_attempts.delete_one({"identifier": identifier})
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return {
        "id": user_id,
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "created_at": user["created_at"].isoformat() if isinstance(user["created_at"], datetime) else user["created_at"]
    }

@api_router.post("/auth/logout")
async def logout(response: Response, user: dict = Depends(get_current_user)):
    response.delete_cookie("access_token", path="/", samesite="lax")
    response.delete_cookie("refresh_token", path="/", samesite="lax")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Refresh token not found")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        user_id = str(user["_id"])
        access_token = create_access_token(user_id, user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# EVENT ENDPOINTS
@api_router.post("/events", response_model=EventResponse)
async def create_event(event: EventInput, admin: dict = Depends(get_admin_user)):
    event_dict = event.model_dump()
    event_dict["created_at"] = datetime.now(timezone.utc)
    
    # Initialize seat map
    seats = []
    seat_types = [t.name for t in event.ticket_types]
    for row_idx in range(event.rows):
        row_letter = chr(65 + row_idx)
        for seat_num in range(1, event.seats_per_row + 1):
            seat_type = seat_types[row_idx % len(seat_types)]
            seats.append({
                "row": row_letter,
                "number": seat_num,
                "type": seat_type,
                "status": "available"
            })
    event_dict["seats"] = seats
    
    result = await db.events.insert_one(event_dict)
    event_dict["id"] = str(result.inserted_id)
    event_dict["created_at"] = event_dict["created_at"].isoformat()
    event_dict.pop("seats", None)
    return event_dict

@api_router.get("/events", response_model=List[EventResponse])
async def get_events():
    events = await db.events.find({}, {"_id": 1, "title": 1, "description": 1, "date": 1, "time": 1, "venue": 1, "image_url": 1, "ticket_types": 1, "total_seats": 1, "rows": 1, "seats_per_row": 1, "created_at": 1}).to_list(100)
    for event in events:
        event["id"] = str(event.pop("_id"))
        event["created_at"] = event["created_at"].isoformat() if isinstance(event["created_at"], datetime) else event["created_at"]
    return events

@api_router.get("/events/{event_id}")
async def get_event(event_id: str):
    event = await db.events.find_one({"_id": ObjectId(event_id)})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    event["id"] = str(event.pop("_id"))
    event["created_at"] = event["created_at"].isoformat() if isinstance(event["created_at"], datetime) else event["created_at"]
    return event

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, admin: dict = Depends(get_admin_user)):
    result = await db.events.delete_one({"_id": ObjectId(event_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event deleted successfully"}

# BOOKING ENDPOINTS
@api_router.post("/bookings/create")
async def create_booking(booking: BookingInput, request: Request):
    # Check if authenticated or guest
    user = None
    try:
        user = await get_current_user(request)
    except HTTPException:
        if not booking.guest_name or not booking.guest_email:
            raise HTTPException(status_code=400, detail="Guest name and email required for guest checkout")
    
    # Fetch event
    event = await db.events.find_one({"_id": ObjectId(booking.event_id)})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Check seat availability
    seat_identifiers = [f"{s['row']}{s['number']}" for s in booking.seats]
    for seat_id in seat_identifiers:
        seat = next((s for s in event["seats"] if f"{s['row']}{s['number']}" == seat_id), None)
        if not seat or seat["status"] != "available":
            raise HTTPException(status_code=400, detail=f"Seat {seat_id} is not available")
    
    # Calculate total amount
    ticket_type_obj = next((t for t in event["ticket_types"] if t["name"] == booking.ticket_type), None)
    if not ticket_type_obj:
        raise HTTPException(status_code=400, detail="Invalid ticket type")
    
    total_amount = ticket_type_obj["price"] * len(booking.seats)
    
    # Create Razorpay order
    razorpay_order = razorpay_client.order.create({
        "amount": total_amount * 100,
        "currency": "INR",
        "payment_capture": 1
    })
    
    # Create booking
    booking_doc = {
        "event_id": booking.event_id,
        "event_title": event["title"],
        "user_id": user["id"] if user else None,
        "guest_name": booking.guest_name,
        "guest_email": booking.guest_email,
        "seats": booking.seats,
        "ticket_type": booking.ticket_type,
        "total_amount": total_amount,
        "payment_status": "pending",
        "razorpay_order_id": razorpay_order["id"],
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.bookings.insert_one(booking_doc)
    
    # Reserve seats temporarily (15 min hold) - iterate and mark each selected seat
    updated_seats = event["seats"]
    for seat in updated_seats:
        if f"{seat['row']}{seat['number']}" in seat_identifiers:
            seat["status"] = "reserved"
    await db.events.update_one(
        {"_id": ObjectId(booking.event_id)},
        {"$set": {"seats": updated_seats}}
    )
    
    return {
        "booking_id": str(result.inserted_id),
        "razorpay_order_id": razorpay_order["id"],
        "razorpay_key_id": os.environ["RAZORPAY_KEY_ID"],
        "amount": total_amount * 100,
        "currency": "INR"
    }

async def _mark_booking_paid(booking_id_str: str, razorpay_payment_id: str) -> dict:
    """Idempotently mark a booking as paid + transition its seats to 'booked'.
    Safe to call from /verify (client) and /webhook (server). Returns the booking dict."""
    from bson.errors import InvalidId
    try:
        oid = ObjectId(booking_id_str)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid booking ID")

    booking = await db.bookings.find_one({"_id": oid})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")

    # Idempotency: if already completed, do nothing
    if booking.get("payment_status") == "completed":
        return booking

    await db.bookings.update_one(
        {"_id": oid},
        {"$set": {
            "payment_status": "completed",
            "razorpay_payment_id": razorpay_payment_id,
            "payment_completed_at": datetime.now(timezone.utc)
        }}
    )

    # Mark seats as booked
    seat_identifiers = {f"{s['row']}{s['number']}" for s in booking["seats"]}
    event = await db.events.find_one({"_id": ObjectId(booking["event_id"])})
    if event:
        updated_seats = event["seats"]
        for seat in updated_seats:
            if f"{seat['row']}{seat['number']}" in seat_identifiers:
                seat["status"] = "booked"
        await db.events.update_one(
            {"_id": ObjectId(booking["event_id"])},
            {"$set": {"seats": updated_seats}}
        )
    return booking


@api_router.post("/bookings/verify")
async def verify_payment(verify: PaymentVerifyInput):
    # Verify signature
    generated_signature = hmac.new(
        os.environ["RAZORPAY_KEY_SECRET"].encode(),
        f"{verify.razorpay_order_id}|{verify.razorpay_payment_id}".encode(),
        hashlib.sha256
    ).hexdigest()

    if generated_signature != verify.razorpay_signature:
        raise HTTPException(status_code=400, detail="Invalid payment signature")

    await _mark_booking_paid(verify.booking_id, verify.razorpay_payment_id)
    return {"message": "Payment verified successfully", "status": "completed"}


@api_router.post("/razorpay/webhook")
async def razorpay_webhook(request: Request):
    """Razorpay server-to-server webhook. Configure in dashboard with the same
    RAZORPAY_WEBHOOK_SECRET as env. Subscribe to at least 'payment.captured'."""
    payload_bytes = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")

    webhook_secret = os.environ.get("RAZORPAY_WEBHOOK_SECRET", "")
    if not webhook_secret:
        logger.error("RAZORPAY_WEBHOOK_SECRET not configured")
        raise HTTPException(status_code=500, detail="Webhook secret not configured")

    expected = hmac.new(webhook_secret.encode(), payload_bytes, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        logger.warning("Razorpay webhook signature mismatch")
        raise HTTPException(status_code=400, detail="Invalid signature")

    try:
        body = json.loads(payload_bytes)
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JSON")

    event_name = body.get("event", "")
    payment_entity = body.get("payload", {}).get("payment", {}).get("entity", {})

    # Persist raw event for audit
    await db.razorpay_events.insert_one({
        "event": event_name,
        "payload": body,
        "received_at": datetime.now(timezone.utc)
    })

    # Only payment.captured advances state
    if event_name != "payment.captured":
        return {"status": "ignored", "event": event_name}

    razorpay_order_id = payment_entity.get("order_id")
    razorpay_payment_id = payment_entity.get("id")
    if not razorpay_order_id or not razorpay_payment_id:
        raise HTTPException(status_code=400, detail="Missing order_id or payment id")

    booking = await db.bookings.find_one({"razorpay_order_id": razorpay_order_id})
    if not booking:
        logger.warning(f"Webhook received for unknown order_id={razorpay_order_id}")
        return {"status": "no_matching_booking"}

    await _mark_booking_paid(str(booking["_id"]), razorpay_payment_id)
    return {"status": "processed", "booking_id": str(booking["_id"])}

@api_router.get("/bookings/my-bookings")
async def get_my_bookings(user: dict = Depends(get_current_user)):
    bookings = await db.bookings.find({"user_id": user["id"], "payment_status": "completed"}, {"_id": 1, "event_title": 1, "seats": 1, "ticket_type": 1, "total_amount": 1, "created_at": 1}).to_list(100)
    for booking in bookings:
        booking["id"] = str(booking.pop("_id"))
        booking["created_at"] = booking["created_at"].isoformat() if isinstance(booking["created_at"], datetime) else booking["created_at"]
    return bookings

@api_router.get("/admin/bookings")
async def get_all_bookings(admin: dict = Depends(get_admin_user)):
    bookings = await db.bookings.find({"payment_status": "completed"}).to_list(500)
    for booking in bookings:
        booking["id"] = str(booking.pop("_id"))
        booking["created_at"] = booking["created_at"].isoformat() if isinstance(booking["created_at"], datetime) else booking["created_at"]
    return bookings

# VOLUNTEER ENDPOINTS
class VolunteerInput(BaseModel):
    event_id: str
    name: str
    email: EmailStr
    phone: str
    motivation: str
    availability: str
    skills: str

@api_router.post("/volunteers")
async def submit_volunteer(volunteer: VolunteerInput):
    event = await db.events.find_one({"_id": ObjectId(volunteer.event_id)})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    doc = volunteer.model_dump()
    doc["event_title"] = event["title"]
    doc["status"] = "pending"
    doc["created_at"] = datetime.now(timezone.utc)
    result = await db.volunteers.insert_one(doc)
    return {"id": str(result.inserted_id), "message": "Volunteer application received"}

@api_router.get("/admin/volunteers")
async def get_all_volunteers(admin: dict = Depends(get_admin_user)):
    volunteers = await db.volunteers.find({}).sort("created_at", -1).to_list(500)
    for v in volunteers:
        v["id"] = str(v.pop("_id"))
        v["created_at"] = v["created_at"].isoformat() if isinstance(v["created_at"], datetime) else v["created_at"]
    return volunteers

# BOOKING DETAIL ENDPOINT (for confirmation page)
@api_router.get("/bookings/{booking_id}")
async def get_booking_detail(booking_id: str):
    from bson.errors import InvalidId
    try:
        oid = ObjectId(booking_id)
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid booking ID")
    booking = await db.bookings.find_one({"_id": oid})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    booking["id"] = str(booking.pop("_id"))
    booking["created_at"] = booking["created_at"].isoformat() if isinstance(booking["created_at"], datetime) else booking["created_at"]
    if booking.get("payment_completed_at") and isinstance(booking["payment_completed_at"], datetime):
        booking["payment_completed_at"] = booking["payment_completed_at"].isoformat()
    return booking

# Admin seeding
async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@ticketplatform.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
    
    # Write test credentials
    Path("/app/memory").mkdir(exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {admin_password}\n")
        f.write("- Role: admin\n\n")
        f.write("## Auth Endpoints\n")
        f.write("- POST /api/auth/register\n")
        f.write("- POST /api/auth/login\n")
        f.write("- POST /api/auth/logout\n")
        f.write("- GET /api/auth/me\n")

@app.on_event("startup")
async def startup_event():
    await seed_admin()
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get('FRONTEND_URL', 'http://localhost:3000')],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()