import React, { useState, useEffect, useCallback } from 'react';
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

  const fetchBookings = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/bookings/my-bookings`, { withCredentials: true });
      setBookings(data);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching bookings:', error);
      }
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchBookings();
  }, [user, navigate, fetchBookings]);

  return (
    <div className="min-h-screen bg-[#0E6FFF]" data-testid="my-bookings-page">
      <div className="absolute inset-0 bg-texture" />

      {/* Header */}
      <header className="relative z-10 border-b border-white/20 bg-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate('/')}
            data-testid="back-to-home-button"
            className="flex items-center gap-2 text-[#ffffff] hover:text-[#2DE0B0] transition-colors duration-200"
          >
            <ArrowLeft size={24} weight="duotone" />
            <span className="uppercase text-sm tracking-wide font-medium">Back to Home</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl lg:text-5xl font-bold text-[#ffffff] mb-8 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
          My Bookings
        </h1>

        {loading && (
          <div className="text-center py-12" data-testid="bookings-loading">
            <div className="text-white/80 text-lg">Loading bookings...</div>
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <div className="text-center py-12 bg-white/10 border border-white/20 p-8" data-testid="no-bookings">
            <Ticket size={64} weight="duotone" className="text-white/80 mx-auto mb-4" />
            <p className="text-white/80 text-lg mb-4">No bookings yet.</p>
            <Link to="/" className="inline-block px-6 py-3 btn-mint uppercase text-sm tracking-wide font-bold">
              Browse Events
            </Link>
          </div>
        )}

        {!loading && bookings.length > 0 && (
          <div className="space-y-6" data-testid="bookings-list">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-white/10 border border-white/20 p-6 hover:border-[#2DE0B0] transition-colors duration-200"
                data-testid={`booking-${booking.id}`}
              >
                <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                  <div className="flex-1">
                    <h3 className="text-2xl font-bold text-[#ffffff] mb-3 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                      {booking.event_title}
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-white/80">
                        <Armchair size={16} weight="duotone" className="text-[#2DE0B0]" />
                        <span>
                          Seats: {booking.seats.map((s) => `${s.row}${s.number}`).join(', ')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-white/80">
                        <Ticket size={16} weight="duotone" className="text-[#2DE0B0]" />
                        <span>Ticket Type: {booking.ticket_type}</span>
                      </div>
                      <div className="flex items-center gap-2 text-white/80">
                        <CalendarBlank size={16} weight="duotone" className="text-[#2DE0B0]" />
                        <span>Booked on: {new Date(booking.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-bold text-[#2DE0B0] mb-2">₹{booking.total_amount}</div>
                    <div className="px-4 py-2 bg-[#2DE0B0] bg-opacity-10 border border-[#2DE0B0] text-[#2DE0B0] text-sm uppercase tracking-wide font-medium">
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