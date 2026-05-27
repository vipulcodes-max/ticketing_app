# Ekklesia - Event Ticket Purchasing Platform

## Original Problem Statement
Ticket purchasing website that can integrate Razorpay and take UPI payments.

## User Choices
- Type: Events + Generic tickets
- Features: Seat selection/mapping, Multiple ticket types (VIP/Regular/Economy), Booking history, Admin panel
- Auth: JWT email/password + Guest checkout
- Design: Modern & vibrant (vivid blue + mint theme), brand "Ekklesia"
- Payments: Razorpay (test mode with user-provided keys)

## Architecture
- Backend: FastAPI + MongoDB (motor) + JWT (httpOnly cookies) + bcrypt + Razorpay SDK
- Frontend: React 19 + React Router + Tailwind + Phosphor Icons + sonner toasts
- Auth: JWT access (15min) + refresh (7d) via httpOnly cookies; admin seeded on startup
- Payments: Razorpay Order → Checkout modal → HMAC SHA256 signature verify → seat status updated to "booked"

## Core Requirements (Static)
1. Browse events (public)
2. View event detail with interactive seat map
3. Select seats (multi-select); choose ticket type
4. Pay via Razorpay UPI (guest or authenticated)
5. Signature-verified payment confirmation
6. User booking history
7. Admin: create/delete events, view all bookings + revenue stats

## What's Been Implemented (as of Feb 2026)
- Auth: register, login, logout, me, refresh, brute-force protection, admin seed
- Events: CRUD (admin); public list/detail
- Seat map: row × seats_per_row grid generated per event; statuses: available/reserved/booked
- Bookings: guest + authenticated create; Razorpay order creation; signature verification; reservation→booked flow
- Admin Panel: stats (events/bookings/revenue), event creation form with dynamic ticket types, event list with delete, all-bookings view
- My Bookings: confirmed bookings list for logged-in users
- Design: Ekklesia brand, vivid blue (#0E6FFF) + mint (#2DE0B0), glass-morphism cards, pill buttons, Cabinet Grotesk + Satoshi fonts

## User Personas
- Event-goer (guest): browses events → picks seats → checks out as guest
- Registered user: same flow + booking history
- Admin: creates events, monitors bookings/revenue

## Known Limitations (P1/P2 backlog)
- P1: /api/bookings/verify is not tied to booking owner — anyone with valid signature + booking_id could mark it complete. Tie to session/guest email.
- P1: No webhook endpoint for async payment confirmations (Razorpay can retry)
- P2: No event search/filter, no pagination on admin endpoints
- P2: No password reset flow (forgot-password/reset-password endpoints stubbed)
- P2: No email/SMS ticket delivery to guest email after payment
- P2: No QR code generation for ticket at event entry
- P2: server.py monolithic — should be split into routers for scale

## Test Credentials
- Admin: admin@ticketplatform.com / Admin@123
- Razorpay test key_id: rzp_test_SuHDOHuiGh16gL

## Next Tasks
1. Tie payment verification to booking owner (security P1)
2. Add Razorpay webhook for async confirmation
3. Send confirmation email with QR code to guest email
4. Event search + categories
5. Password reset flow
