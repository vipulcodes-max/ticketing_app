import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Ticket, CalendarBlank, Armchair } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchBookings();
  }, [user]);

  const fetchBookings = async () => {
    try {
      const { data } = await axios.get(`${API}/bookings/my-bookings`, { withCredentials: true });
      setBookings(data);
    } catch (error) {
      console.error('Error fetching bookings:', error);
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a]" data-testid="my-bookings-page">
      <div className="absolute inset-0 bg-texture" />

      {/* Header */}
      <header className="relative z-10 border-b border-[#27272a] bg-[#18181b]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/')}
            data-testid="back-to-home-button"
            className="flex items-center gap-2 text-[#fafafa] hover:text-[#e0ff00] transition-colors duration-200"
          >
            <ArrowLeft size={24} weight="duotone" />
            <span className="uppercase text-sm tracking-wide font-medium">Back to Home</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl lg:text-5xl font-bold text-[#fafafa] mb-8 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
          My Bookings
        </h1>

        {loading ? (
          <div className="text-center py-12" data-testid="bookings-loading">
            <div className="text-[#a1a1aa] text-lg">Loading bookings...</div>
          </div>
        ) : bookings.length === 0 ? (
          <div className="text-center py-12 bg-[#18181b] border border-[#27272a] p-8" data-testid="no-bookings">
            <Ticket size={64} weight="duotone" className="text-[#a1a1aa] mx-auto mb-4" />
            <p className="text-[#a1a1aa] text-lg mb-4">No bookings yet.</p>
            <Link to="/" className="inline-block px-6 py-3 btn-volt uppercase text-sm tracking-wide font-bold">
              Browse Events
            </Link>
          </div>
        ) : (
          <div className="space-y-6" data-testid="bookings-list">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-[#18181b] border border-[#27272a] p-6 hover:border-[#00f0ff] transition-colors duration-200"
                data-testid={`booking-${booking.id}`}
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-[#fafafa] mb-3 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
                      {booking.event_title}
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-[#a1a1aa]">
                        <Armchair size={16} weight="duotone" className="text-[#00f0ff]" />
                        <span>
                          Seats: {booking.seats.map((s) => `${s.row}${s.number}`).join(', ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[#a1a1aa]">
                        <Ticket size={16} weight="duotone" className="text-[#00f0ff]" />
                        <span>Ticket Type: {booking.ticket_type}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#a1a1aa]">
                        <CalendarBlank size={16} weight="duotone" className="text-[#00f0ff]" />
                        <span>Booked on: {new Date(booking.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-[#e0ff00] mb-2">₹{booking.total_amount}</div>
                    <div className="px-4 py-2 bg-[#34c759] bg-opacity-10 border border-[#34c759] text-[#34c759] text-sm uppercase tracking-wide font-medium">
                      Confirmed
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyBookings;