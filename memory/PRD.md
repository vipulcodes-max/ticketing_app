# Ekklesia - Event Ticket Purchasing Platform

## Original Problem Statement
Ticket purchasing website that can integrate Razorpay and take UPI payments.

## User Choices (incremental)
- Type: Events + Generic tickets
- Features: Seat selection, multiple ticket types, booking history, admin panel
- Auth: JWT + Guest checkout
- Design: Modern & vibrant — vibrant blue (#0E6FFF) + mint (#2DE0B0), Bricolage Grotesque font, brand "Ekklesia"
- Payments: Razorpay test mode
- Add-ons: QR-code ticket on confirmation page (no email needed), Volunteer form per event

## Architecture
- Backend: FastAPI + MongoDB (motor) + JWT (httpOnly cookies) + bcrypt + Razorpay SDK
- Frontend: React 19 + React Router + Tailwind + Phosphor Icons + sonner toasts + qrcode.react
- Auth: access (15min) + refresh (7d) cookies; admin seeded on startup
- Payments: Razorpay Order → Checkout modal → HMAC SHA256 verify → seat status updated; user redirected to /booking/:id confirmation
- Volunteers: public POST /api/volunteers, admin GET /api/admin/volunteers

## What's Been Implemented (Feb 2026)
- Auth: register, login, logout, me, refresh, brute-force, admin seed
- Events: CRUD (admin); public list/detail; seat map (rows × seats_per_row) generated on create
- Bookings: guest + authenticated create; Razorpay order creation; signature verification; reservation → booked flow
- Booking Confirmation: /booking/:id with QR code (qrcode.react), download as SVG, ticket details
- Volunteer Form: /event/:id/volunteer with 6 fields (name, email, phone, motivation, availability, skills); success screen
- Admin Panel: 4 stats cards (events/bookings/revenue/volunteers), event CRUD, all bookings list, all volunteers list
- My Bookings: confirmed bookings list for users
- Design: Vibrant blue background, mint accents, Bricolage Grotesque font globally, pill buttons, glass-morphism cards
- Robustness: ObjectId validation on GET /api/bookings/{id} returns 400 instead of 500

## Test Credentials
- Admin: admin@ticketplatform.com / Admin@123
- Razorpay test key_id: rzp_test_SuHDOHuiGh16gL

## Known Follow-ups (P1/P2)
- P1: Authorize GET /api/bookings/{id} — currently anyone with valid ObjectId can read booking PII; add signed token or owner check
- P1: Authorize POST /api/bookings/verify — anyone with valid Razorpay signature can mark a booking complete
- P1: Razorpay webhook endpoint for async confirmations (idempotency)
- P2: Email/SMS QR ticket delivery (currently on-page only)
- P2: Password reset flow
- P2: Event search/filter + pagination
- P2: Split server.py into routers (auth/events/bookings/volunteers)
- P2: Volunteer input length validation + rate limiting

## Next Tasks
1. Add signed-token access for guest booking confirmation links
2. Tie /verify endpoint to authenticated user / guest_email
3. Add Razorpay webhook
4. Email QR ticket via Resend/SendGrid when keys provided
