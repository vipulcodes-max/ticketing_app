import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Ticket, CalendarBlank, MapPin, SignOut, User as UserIcon } from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Home = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const { data } = await axios.get(`${API}/events`);
      setEvents(data);
    } catch (error) {
      console.error('Error fetching events:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0e1a]">
      <div className="absolute inset-0 bg-texture" />
      
      {/* Header */}
      <header className="relative z-10 border-b border-[#1c2540] bg-[#131a2b]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2" data-testid="home-logo">
            <Ticket size={32} weight="duotone" className="text-[#3b82f6]" />
            <span className="text-2xl font-bold text-[#e6f4f1] uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
              QuickTix
            </span>
          </Link>

          <nav className="flex items-center gap-4">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    data-testid="admin-panel-link"
                    className="px-4 py-2 text-[#e6f4f1] hover:text-[#3b82f6] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                  >
                    Admin Panel
                  </Link>
                )}
                <Link
                  to="/my-bookings"
                  data-testid="my-bookings-link"
                  className="px-4 py-2 text-[#e6f4f1] hover:text-[#3b82f6] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                >
                  My Bookings
                </Link>
                <div className="flex items-center gap-2 px-4 py-2 bg-[#1c2540] border border-[#1c2540]">
                  <UserIcon size={16} weight="duotone" className="text-[#5eead4]" />
                  <span className="text-[#e6f4f1] text-sm">{user.name}</span>
                </div>
                <button
                  onClick={logout}
                  data-testid="logout-button"
                  className="px-4 py-2 text-[#ff3b30] hover:bg-[#1c2540] transition-colors duration-200 uppercase text-sm tracking-wide font-medium flex items-center gap-2"
                >
                  <SignOut size={16} weight="duotone" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  data-testid="login-header-link"
                  className="px-4 py-2 text-[#e6f4f1] hover:text-[#3b82f6] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  data-testid="register-header-link"
                  className="px-6 py-2 btn-primary uppercase text-sm tracking-wide font-bold"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <div className="relative z-10 bg-[#131a2b] border-b border-[#1c2540]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-3xl">
            <h1 className="text-5xl lg:text-6xl font-bold text-[#e6f4f1] mb-6 uppercase tracking-tight leading-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }} data-testid="hero-title">
              Book Events.
              <br />
              <span className="text-[#3b82f6]">Pay Instantly.</span>
            </h1>
            <p className="text-lg lg:text-xl text-[#94a3b8] leading-relaxed">
              Secure your spot at the hottest events with seamless UPI payments powered by Razorpay. Book now, party later.
            </p>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h2 className="text-3xl lg:text-4xl font-bold text-[#e6f4f1] uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }} data-testid="events-section-title">
            Upcoming Events
          </h2>
        </div>

        {loading ? (
          <div className="text-center py-12" data-testid="events-loading">
            <div className="text-[#94a3b8] text-lg">Loading events...</div>
          </div>
        ) : events.length === 0 ? (
          <div className="text-center py-12 bg-[#131a2b] border border-[#1c2540] p-8" data-testid="no-events">
            <Ticket size={64} weight="duotone" className="text-[#94a3b8] mx-auto mb-4" />
            <p className="text-[#94a3b8] text-lg">No events available at the moment.</p>
            {user?.role === 'admin' && (
              <Link to="/admin" className="inline-block mt-4 px-6 py-3 btn-primary uppercase text-sm tracking-wide font-bold">
                Create Event
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="events-grid">
            {events.map((event) => (
              <Link
                key={event.id}
                to={`/event/${event.id}`}
                className="event-card overflow-hidden group"
                data-testid={`event-card-${event.id}`}
              >
                <div className="aspect-video overflow-hidden bg-[#1c2540]">
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-[#e6f4f1] mb-3 uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
                    {event.title}
                  </h3>
                  <div className="space-y-2 text-sm text-[#94a3b8]">
                    <div className="flex items-center gap-2">
                      <CalendarBlank size={16} weight="duotone" className="text-[#5eead4]" />
                      <span>{event.date} at {event.time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={16} weight="duotone" className="text-[#5eead4]" />
                      <span>{event.venue}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {event.ticket_types.map((ticket, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 text-xs font-medium border uppercase tracking-wide"
                        style={{
                          borderColor: ticket.color,
                          color: ticket.color,
                        }}
                      >
                        {ticket.name} - ₹{ticket.price}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#1c2540] bg-[#131a2b] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-[#94a3b8] text-sm">
            <p>&copy; 2026 QuickTix. Powered by Razorpay.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;