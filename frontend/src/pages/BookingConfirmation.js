import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle, CalendarBlank, MapPin, Armchair, Ticket, DownloadSimple, House } from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const BookingConfirmation = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchBooking = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/bookings/${bookingId}`);
      setBooking(data);
      const eventRes = await axios.get(`${API}/events/${data.event_id}`);
      setEvent(eventRes.data);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching booking:', error);
      }
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  const handleDownloadTicket = () => {
    const svg = document.getElementById('booking-qr-code');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ticket-${bookingId}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0E6FFF]">
        <div className="text-white text-lg">Loading your ticket...</div>
      </div>
    );
  }

  if (!booking || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0E6FFF]">
        <div className="text-white text-lg">Booking not found</div>
      </div>
    );
  }

  const qrPayload = JSON.stringify({
    booking_id: booking.id,
    event_id: booking.event_id,
    event: booking.event_title,
    seats: booking.seats.map((s) => `${s.row}${s.number}`).join(','),
    ticket_type: booking.ticket_type,
    amount: booking.total_amount,
    name: booking.guest_name || 'Registered User',
  });

  const isPaid = booking.payment_status === 'completed';

  return (
    <div className="min-h-screen bg-[#0E6FFF] relative overflow-hidden" data-testid="booking-confirmation-page">
      <div className="mint-blob" style={{ width: '500px', height: '500px', top: '-150px', right: '-150px' }} />
      <div className="mint-blob" style={{ width: '400px', height: '400px', bottom: '-150px', left: '-100px', opacity: 0.25 }} />

      <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <CheckCircle size={80} weight="fill" className="text-[#2DE0B0] mx-auto mb-4" />
          <h1 className="text-5xl lg:text-6xl font-black text-white mb-3 tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }} data-testid="confirmation-title">
            You're in.
          </h1>
          <p className="text-lg text-white/90">
            {isPaid ? 'Payment confirmed. Show this QR at the gate.' : 'Booking pending payment confirmation.'}
          </p>
        </div>

        <div className="glass-panel p-8 lg:p-10" data-testid="ticket-card">
          {/* QR Code */}
          <div className="bg-white p-6 rounded-3xl mb-8 flex flex-col items-center">
            <QRCodeSVG
              id="booking-qr-code"
              value={qrPayload}
              size={240}
              level="H"
              fgColor="#003fa3"
              bgColor="#ffffff"
              data-testid="ticket-qr-code"
            />
            <p className="text-[#003fa3] text-xs font-mono mt-4 break-all text-center">#{booking.id.slice(-12).toUpperCase()}</p>
          </div>

          {/* Event Details */}
          <h2 className="text-3xl font-black text-white mb-6 tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
            {booking.event_title}
          </h2>

          <div className="space-y-4 mb-8">
            <div className="flex items-center gap-3 text-white">
              <CalendarBlank size={22} weight="duotone" className="text-[#2DE0B0]" />
              <span className="text-base">{event.date} at {event.time}</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <MapPin size={22} weight="duotone" className="text-[#2DE0B0]" />
              <span className="text-base">{event.venue}</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <Armchair size={22} weight="duotone" className="text-[#2DE0B0]" />
              <span className="text-base">
                Seats: <strong>{booking.seats.map((s) => `${s.row}${s.number}`).join(', ')}</strong>
              </span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <Ticket size={22} weight="duotone" className="text-[#2DE0B0]" />
              <span className="text-base">
                {booking.ticket_type} · <strong>₹{booking.total_amount}</strong>
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleDownloadTicket}
              data-testid="download-ticket-button"
              className="btn-mint flex-1 px-6 py-4 uppercase text-sm tracking-wide flex items-center justify-center gap-2"
            >
              <DownloadSimple size={20} weight="bold" />
              Download Ticket
            </button>
            <button
              onClick={() => navigate('/')}
              data-testid="back-home-button"
              className="btn-ghost flex-1 px-6 py-4 uppercase text-sm tracking-wide flex items-center justify-center gap-2"
            >
              <House size={20} weight="duotone" />
              Back to Home
            </button>
          </div>
        </div>

        <p className="text-center text-white/70 text-sm mt-6">
          Save this page or screenshot the QR. Lost the link? Contact support with your booking ID.
        </p>
      </main>
    </div>
  );
};

export default BookingConfirmation;
