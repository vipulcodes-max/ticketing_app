import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, formatApiErrorDetail } from '../contexts/AuthContext';
import { ArrowLeft, CalendarBlank, MapPin, Ticket as TicketIcon, CurrencyInr } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const EventDetail = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [selectedTicketType, setSelectedTicketType] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [showCheckout, setShowCheckout] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  useEffect(() => {
    // Load Razorpay script
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const fetchEvent = async () => {
    try {
      const { data } = await axios.get(`${API}/events/${eventId}`);
      setEvent(data);
      if (data.ticket_types.length > 0) {
        setSelectedTicketType(data.ticket_types[0].name);
      }
    } catch (error) {
      console.error('Error fetching event:', error);
      toast.error('Failed to load event details');
    } finally {
      setLoading(false);
    }
  };

  const toggleSeat = (seat) => {
    if (seat.status !== 'available') return;

    const seatId = `${seat.row}${seat.number}`;
    const isSelected = selectedSeats.some((s) => `${s.row}${s.number}` === seatId);

    if (isSelected) {
      setSelectedSeats(selectedSeats.filter((s) => `${s.row}${s.number}` !== seatId));
    } else {
      setSelectedSeats([...selectedSeats, seat]);
    }
  };

  const isSeatSelected = (seat) => {
    return selectedSeats.some((s) => s.row === seat.row && s.number === seat.number);
  };

  const getSeatClass = (seat) => {
    if (seat.status === 'booked' || seat.status === 'reserved') {
      return 'seat-booked';
    }
    if (isSeatSelected(seat)) {
      return 'seat-selected';
    }
    return 'seat-available';
  };

  const calculateTotal = () => {
    if (!selectedTicketType || !event) return 0;
    const ticketType = event.ticket_types.find((t) => t.name === selectedTicketType);
    return ticketType ? ticketType.price * selectedSeats.length : 0;
  };

  const handleProceedToCheckout = () => {
    if (selectedSeats.length === 0) {
      toast.error('Please select at least one seat');
      return;
    }
    setShowCheckout(true);
  };

  const handlePayment = async () => {
    if (!user && (!guestName || !guestEmail)) {
      toast.error('Please enter your name and email');
      return;
    }

    setProcessing(true);

    try {
      const bookingPayload = {
        event_id: eventId,
        seats: selectedSeats,
        ticket_type: selectedTicketType,
        guest_name: !user ? guestName : undefined,
        guest_email: !user ? guestEmail : undefined,
      };

      const config = user ? { withCredentials: true } : {};
      const { data } = await axios.post(`${API}/bookings/create`, bookingPayload, config);

      const options = {
        key: data.razorpay_key_id,
        amount: data.amount,
        currency: data.currency,
        order_id: data.razorpay_order_id,
        name: 'QuickTix',
        description: event.title,
        handler: async (response) => {
          try {
            await axios.post(`${API}/bookings/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              booking_id: data.booking_id,
            });
            toast.success('Payment successful! Booking confirmed.');
            if (user) {
              navigate('/my-bookings');
            } else {
              navigate('/');
            }
          } catch (error) {
            toast.error('Payment verification failed');
          }
        },
        prefill: {
          name: user ? user.name : guestName,
          email: user ? user.email : guestEmail,
        },
        theme: {
          color: '#3b82f6',
        },
        modal: {
          ondismiss: () => {
            setProcessing(false);
            toast.error('Payment cancelled');
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (error) {
      console.error('Payment error:', error);
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || 'Payment failed');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0e1a]">
        <div className="text-[#e6f4f1] text-lg">Loading event...</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0e1a]">
        <div className="text-[#e6f4f1] text-lg">Event not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0e1a]" data-testid="event-detail-page">
      <div className="absolute inset-0 bg-texture" />

      {/* Header */}
      <header className="relative z-10 border-b border-[#1c2540] bg-[#131a2b]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/')}
            data-testid="back-button"
            className="flex items-center gap-2 text-[#e6f4f1] hover:text-[#3b82f6] transition-colors duration-200"
          >
            <ArrowLeft size={24} weight="duotone" />
            <span className="uppercase text-sm tracking-wide font-medium">Back to Events</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          {/* Event Info */}
          <div>
            <img
              src={event.image_url}
              alt={event.title}
              className="w-full aspect-video object-cover border border-[#1c2540] mb-6"
            />
            <h1 className="text-4xl lg:text-5xl font-bold text-[#e6f4f1] mb-4 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }} data-testid="event-title">
              {event.title}
            </h1>
            <p className="text-[#94a3b8] leading-relaxed mb-6">{event.description}</p>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-[#e6f4f1]">
                <CalendarBlank size={20} weight="duotone" className="text-[#5eead4]" />
                <span>{event.date} at {event.time}</span>
              </div>
              <div className="flex items-center gap-3 text-[#e6f4f1]">
                <MapPin size={20} weight="duotone" className="text-[#5eead4]" />
                <span>{event.venue}</span>
              </div>
            </div>
          </div>

          {/* Ticket Type Selection */}
          <div className="bg-[#131a2b] border border-[#1c2540] p-6">
            <h2 className="text-2xl font-bold text-[#e6f4f1] mb-6 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Select Ticket Type
            </h2>
            <div className="space-y-3" data-testid="ticket-type-selector">
              {event.ticket_types.map((ticket) => (
                <button
                  key={ticket.name}
                  onClick={() => setSelectedTicketType(ticket.name)}
                  data-testid={`ticket-type-${ticket.name.toLowerCase()}`}
                  className={`w-full p-4 border text-left transition-colors duration-200 ${
                    selectedTicketType === ticket.name
                      ? 'border-[#3b82f6] bg-[#3b82f6] bg-opacity-10'
                      : 'border-[#1c2540] hover:border-[#5eead4]'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <div className="text-[#e6f4f1] font-bold uppercase tracking-wide">{ticket.name}</div>
                      <div className="text-[#94a3b8] text-sm mt-1">{ticket.available_count} seats available</div>
                    </div>
                    <div className="text-[#3b82f6] font-bold text-xl">₹{ticket.price}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Seat Map */}
        <div className="bg-[#131a2b] border border-[#1c2540] p-8 mb-8">
          <h2 className="text-2xl font-bold text-[#e6f4f1] mb-6 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
            Select Your Seats
          </h2>

          {/* Screen Indicator */}
          <div className="mb-8">
            <div className="h-2 bg-[#3b82f6] mx-auto mb-2" style={{ width: '60%' }} />
            <p className="text-center text-[#94a3b8] text-sm uppercase tracking-wide">Screen</p>
          </div>

          {/* Seat Grid */}
          <div className="flex justify-center" data-testid="seat-map">
            <div className="inline-block">
              {Array.from(new Set(event.seats.map((s) => s.row))).map((row) => (
                <div key={row} className="flex items-center gap-2 mb-2">
                  <div className="w-8 text-[#94a3b8] text-sm font-mono font-bold">{row}</div>
                  {event.seats
                    .filter((s) => s.row === row)
                    .map((seat) => (
                      <button
                        key={`${seat.row}${seat.number}`}
                        onClick={() => toggleSeat(seat)}
                        disabled={seat.status !== 'available'}
                        data-testid={`seat-${seat.row}${seat.number}`}
                        className={`seat-button w-10 h-10 text-xs font-bold ${getSeatClass(seat)}`}
                        title={`${seat.row}${seat.number} - ${seat.type}`}
                      >
                        {seat.number}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex justify-center gap-6 mt-8 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 seat-available" />
              <span className="text-[#94a3b8] text-sm">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 seat-selected" />
              <span className="text-[#94a3b8] text-sm">Selected</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 seat-booked" />
              <span className="text-[#94a3b8] text-sm">Booked</span>
            </div>
          </div>
        </div>

        {/* Checkout Section */}
        {selectedSeats.length > 0 && (
          <div className="bg-[#131a2b] border border-[#1c2540] p-8" data-testid="checkout-section">
            <h2 className="text-2xl font-bold text-[#e6f4f1] mb-6 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              Checkout
            </h2>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between text-[#e6f4f1]">
                <span>Selected Seats:</span>
                <span className="font-bold" data-testid="selected-seats-count">
                  {selectedSeats.map((s) => `${s.row}${s.number}`).join(', ')}
                </span>
              </div>
              <div className="flex justify-between text-[#e6f4f1]">
                <span>Ticket Type:</span>
                <span className="font-bold">{selectedTicketType}</span>
              </div>
              <div className="flex justify-between text-[#e6f4f1] text-xl">
                <span className="font-bold">Total:</span>
                <span className="font-bold text-[#3b82f6]" data-testid="total-amount">
                  ₹{calculateTotal()}
                </span>
              </div>
            </div>

            {!user && (
              <div className="space-y-4 mb-6" data-testid="guest-checkout-form">
                <div>
                  <label className="block text-sm font-medium text-[#e6f4f1] mb-2 uppercase tracking-wide">
                    Name
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    data-testid="guest-name-input"
                    className="w-full bg-[#1c2540] border border-[#1c2540] text-[#e6f4f1] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                    placeholder="John Doe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#e6f4f1] mb-2 uppercase tracking-wide">
                    Email
                  </label>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    data-testid="guest-email-input"
                    className="w-full bg-[#1c2540] border border-[#1c2540] text-[#e6f4f1] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
            )}

            <button
              onClick={handlePayment}
              disabled={processing}
              data-testid="pay-now-button"
              className="w-full btn-primary py-4 px-6 text-lg font-bold uppercase tracking-wide disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <CurrencyInr size={24} weight="duotone" />
              {processing ? 'Processing...' : `Pay ₹${calculateTotal()} via UPI`}
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default EventDetail;