import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { Ticket, CalendarBlank, MapPin, SignOut, User as UserIcon } from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Home = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();

  const fetchEvents = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/events`);
      setEvents(data);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching events:', error);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  return (
    <div className="min-h-screen bg-[#0E6FFF]">
      <div className="absolute inset-0 bg-texture" />
      
      {/* Header */}
      <header className="relative z-10 border-b border-white/20 bg-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2" data-testid="home-logo">
            <Ticket size={32} weight="duotone" className="text-[#2DE0B0]" />
            <span className="text-2xl font-bold text-[#ffffff] uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
              Ekklesia
            </span>
          </Link>

          <nav className="flex items-center gap-4">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    data-testid="admin-panel-link"
                    className="px-4 py-2 text-[#ffffff] hover:text-[#2DE0B0] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                  >
                    Admin Panel
                  </Link>
                )}
                <Link
                  to="/my-bookings"
                  data-testid="my-bookings-link"
                  className="px-4 py-2 text-[#ffffff] hover:text-[#2DE0B0] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                >
                  My Bookings
                </Link>
                <div className="flex items-center gap-2 px-4 py-2 bg-white/20 border border-white/20">
                  <UserIcon size={16} weight="duotone" className="text-[#2DE0B0]" />
                  <span className="text-[#ffffff] text-sm">{user.name}</span>
                </div>
                <button
                  onClick={logout}
                  data-testid="logout-button"
                  className="px-4 py-2 text-[#ffd5d0] hover:bg-white/20 transition-colors duration-200 uppercase text-sm tracking-wide font-medium flex items-center gap-2"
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
                  className="px-4 py-2 text-[#ffffff] hover:text-[#2DE0B0] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  data-testid="register-header-link"
                  className="px-6 py-2 btn-mint uppercase text-sm tracking-wide font-bold"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <div className="relative z-10 overflow-hidden">
        <div className="mint-blob" style={{ width: '500px', height: '500px', top: '-100px', right: '-150px' }} />
        <div className="mint-blob" style={{ width: '300px', height: '300px', bottom: '-100px', left: '20%', opacity: 0.2 }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 relative">
          <div className="max-w-4xl">
            <p className="text-base lg:text-lg text-white/90 mb-6 font-medium" data-testid="hero-tagline">
              Event ticketing, <span className="text-[#2DE0B0] font-bold">reimagined</span>
            </p>
            <h1 className="text-5xl lg:text-7xl font-black text-[#ffffff] mb-8 tracking-tight leading-[1.05] text-shadow-soft" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }} data-testid="hero-title">
              Less of the wait,
              <br />
              <span className="text-[#2DE0B0]">more of the show.</span>
            </h1>
            <p className="text-lg lg:text-xl text-white/90 leading-relaxed max-w-2xl mb-10">
              From the first beat to the final encore. Pick your seat, pay with UPI, and walk straight in.
              No queues. No paper. Just <span className="font-bold text-[#2DE0B0]">moments</span>.
            </p>
            <a
              href="#events"
              data-testid="hero-cta-button"
              className="inline-block btn-mint px-10 py-4 text-base uppercase tracking-wide"
            >
              Browse Events
            </a>
          </div>
        </div>
      </div>

      {/* Events Grid */}
      <main id="events" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10 flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="text-sm uppercase tracking-widest text-[#2DE0B0] font-bold mb-2">What's on</p>
            <h2 className="text-4xl lg:text-5xl font-black text-[#ffffff] tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }} data-testid="events-section-title">
              Upcoming Events
            </h2>
          </div>
        </div>

        {loading && (
          <div className="text-center py-12" data-testid="events-loading">
            <div className="text-white/80 text-lg">Loading events...</div>
          </div>
        )}

        {!loading && events.length === 0 && (
          <div className="text-center py-12 bg-white/10 border border-white/20 p-8" data-testid="no-events">
            <Ticket size={64} weight="duotone" className="text-white/80 mx-auto mb-4" />
            <p className="text-white/80 text-lg">No events available at the moment.</p>
            {user?.role === 'admin' && (
              <Link to="/admin" className="inline-block mt-4 px-6 py-3 btn-mint uppercase text-sm tracking-wide font-bold">
                Create Event
              </Link>
            )}
          </div>
        )}

        {!loading && events.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="events-grid">
            {events.map((event) => (
              <Link
                key={event.id}
                to={`/event/${event.id}`}
                className="event-card overflow-hidden group"
                data-testid={`event-card-${event.id}`}
              >
                <div className="aspect-video overflow-hidden bg-white/20">
                  <img
                    src={event.image_url}
                    alt={event.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-[#ffffff] mb-3 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                    {event.title}
                  </h3>
                  <div className="space-y-2 text-sm text-white/80">
                    <div className="flex items-center gap-2">
                      <CalendarBlank size={16} weight="duotone" className="text-[#2DE0B0]" />
                      <span>{event.date} at {event.time}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={16} weight="duotone" className="text-[#2DE0B0]" />
                      <span>{event.venue}</span>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {event.ticket_types.map((ticket) => (
                      <span
                        key={`${event.id}-${ticket.name}`}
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
      <footer className="relative z-10 border-t border-white/20 bg-white/5 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-white/80 text-sm">
            <p>&copy; 2026 Ekklesia. Powered by Razorpay UPI.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;