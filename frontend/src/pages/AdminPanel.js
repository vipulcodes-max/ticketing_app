import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth, formatApiErrorDetail } from '../contexts/AuthContext';
import { ArrowLeft, Plus, CalendarBlank, MapPin, Ticket, Trash, CurrencyInr, HandHeart } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPanel = () => {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    venue: '',
    image_url: 'https://images.unsplash.com/photo-1665035212282-3e117d618b36?w=800',
    rows: 10,
    seats_per_row: 10,
    ticket_types: [
      { _uid: 'tt-1', name: 'Regular', price: 500, color: '#2DE0B0', available_count: 50 },
      { _uid: 'tt-2', name: 'VIP', price: 1000, color: '#2DE0B0', available_count: 30 },
    ],
  });

  const fetchData = useCallback(async () => {
    try {
      const [eventsRes, bookingsRes, volunteersRes] = await Promise.all([
        axios.get(`${API}/events`),
        axios.get(`${API}/admin/bookings`, { withCredentials: true }),
        axios.get(`${API}/admin/volunteers`, { withCredentials: true }),
      ]);
      setEvents(eventsRes.data);
      setBookings(bookingsRes.data);
      setVolunteers(volunteersRes.data);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching data:', error);
      }
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/');
      return;
    }
    fetchData();
  }, [user, navigate, fetchData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleTicketTypeChange = (index, field, value) => {
    const updatedTypes = [...formData.ticket_types];
    updatedTypes[index][field] = field === 'price' || field === 'available_count' ? parseInt(value) : value;
    setFormData({ ...formData, ticket_types: updatedTypes });
  };

  const addTicketType = () => {
    setFormData({
      ...formData,
      ticket_types: [...formData.ticket_types, { _uid: `tt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: '', price: 0, color: '#2DE0B0', available_count: 0 }],
    });
  };

  const removeTicketType = (index) => {
    const updatedTypes = formData.ticket_types.filter((_, i) => i !== index);
    setFormData({ ...formData, ticket_types: updatedTypes });
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        rows: parseInt(formData.rows),
        seats_per_row: parseInt(formData.seats_per_row),
        total_seats: parseInt(formData.rows) * parseInt(formData.seats_per_row),
        // Strip frontend-only _uid before sending to backend
        ticket_types: formData.ticket_types.map(({ _uid, ...rest }) => rest),
      };
      await axios.post(`${API}/events`, payload, { withCredentials: true });
      toast.success('Event created successfully!');
      setShowCreateForm(false);
      fetchData();
      // Reset form
      setFormData({
        title: '',
        description: '',
        date: '',
        time: '',
        venue: '',
        image_url: 'https://images.unsplash.com/photo-1665035212282-3e117d618b36?w=800',
        rows: 10,
        seats_per_row: 10,
        ticket_types: [
          { _uid: 'tt-1', name: 'Regular', price: 500, color: '#2DE0B0', available_count: 50 },
          { _uid: 'tt-2', name: 'VIP', price: 1000, color: '#2DE0B0', available_count: 30 },
        ],
      });
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error creating event:', error);
      }
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || 'Failed to create event');
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await axios.delete(`${API}/events/${eventId}`, { withCredentials: true });
      toast.success('Event deleted successfully');
      fetchData();
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error deleting event:', error);
      }
      toast.error('Failed to delete event');
    }
  };

  const calculateRevenue = () => {
    return bookings.reduce((sum, booking) => sum + booking.total_amount, 0);
  };

  return (
    <div className="min-h-screen bg-[#0E6FFF]" data-testid="admin-panel">
      <div className="absolute inset-0 bg-texture" />

      {/* Header */}
      <header className="relative z-10 border-b border-white/20 bg-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <button
            onClick={() => navigate('/')}
            data-testid="back-to-home-button"
            className="flex items-center gap-2 text-[#ffffff] hover:text-[#2DE0B0] transition-colors duration-200"
          >
            <ArrowLeft size={24} weight="duotone" />
            <span className="uppercase text-sm tracking-wide font-medium">Back to Home</span>
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            data-testid="create-event-button"
            className="px-6 py-2 btn-mint uppercase text-sm tracking-wide font-bold flex items-center gap-2"
          >
            <Plus size={20} weight="bold" />
            Create Event
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h1 className="text-4xl lg:text-5xl font-bold text-[#ffffff] mb-8 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
          Admin Panel
        </h1>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12" data-testid="admin-stats">
          <div className="glass-panel p-6">
            <div className="text-white/80 text-sm uppercase tracking-wide mb-2">Events</div>
            <div className="text-4xl font-black text-[#2DE0B0]">{events.length}</div>
          </div>
          <div className="glass-panel p-6">
            <div className="text-white/80 text-sm uppercase tracking-wide mb-2">Bookings</div>
            <div className="text-4xl font-black text-[#2DE0B0]">{bookings.length}</div>
          </div>
          <div className="glass-panel p-6">
            <div className="text-white/80 text-sm uppercase tracking-wide mb-2">Revenue</div>
            <div className="text-4xl font-black text-[#2DE0B0]">₹{calculateRevenue()}</div>
          </div>
          <div className="glass-panel p-6">
            <div className="text-white/80 text-sm uppercase tracking-wide mb-2">Volunteers</div>
            <div className="text-4xl font-black text-[#2DE0B0]">{volunteers.length}</div>
          </div>
        </div>

        {/* Create Event Form */}
        {showCreateForm && (
          <div className="bg-white/10 border border-white/20 p-8 mb-12" data-testid="create-event-form">
            <h2 className="text-2xl font-bold text-[#ffffff] mb-6 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
              Create New Event
            </h2>
            <form onSubmit={handleCreateEvent} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Title</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    data-testid="event-title-input"
                    className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Venue</label>
                  <input
                    type="text"
                    name="venue"
                    value={formData.venue}
                    onChange={handleInputChange}
                    data-testid="event-venue-input"
                    className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  data-testid="event-description-input"
                  className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                  rows={3}
                  required
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Date</label>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    onChange={handleInputChange}
                    data-testid="event-date-input"
                    className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Time</label>
                  <input
                    type="time"
                    name="time"
                    value={formData.time}
                    onChange={handleInputChange}
                    data-testid="event-time-input"
                    className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                    required
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Rows</label>
                  <input
                    type="number"
                    name="rows"
                    value={formData.rows}
                    onChange={handleInputChange}
                    data-testid="event-rows-input"
                    className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                    min="1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">Seats Per Row</label>
                  <input
                    type="number"
                    name="seats_per_row"
                    value={formData.seats_per_row}
                    onChange={handleInputChange}
                    data-testid="event-seats-per-row-input"
                    className="w-full bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#ffffff] mb-4 uppercase tracking-wide">Ticket Types</label>
                {formData.ticket_types.map((ticket, index) => (
                  <div key={ticket._uid || `tt-${index}`} className="grid md:grid-cols-5 gap-4 mb-4 items-end">
                    <input
                      type="text"
                      placeholder="Name"
                      value={ticket.name}
                      onChange={(e) => handleTicketTypeChange(index, 'name', e.target.value)}
                      className="bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Price"
                      value={ticket.price}
                      onChange={(e) => handleTicketTypeChange(index, 'price', e.target.value)}
                      className="bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                      min="0"
                      required
                    />
                    <input
                      type="number"
                      placeholder="Available Count"
                      value={ticket.available_count}
                      onChange={(e) => handleTicketTypeChange(index, 'available_count', e.target.value)}
                      className="bg-white/20 border border-white/20 text-[#ffffff] px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#2DE0B0]"
                      min="0"
                      required
                    />
                    <input
                      type="color"
                      value={ticket.color}
                      onChange={(e) => handleTicketTypeChange(index, 'color', e.target.value)}
                      className="bg-white/20 border border-white/20 h-12 px-2"
                    />
                    <button
                      type="button"
                      onClick={() => removeTicketType(index)}
                      className="px-4 py-3 bg-[#ffd5d0] text-[#ffffff] hover:bg-opacity-80 transition-colors duration-200"
                    >
                      <Trash size={20} weight="duotone" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addTicketType}
                  className="px-4 py-2 border border-[#2DE0B0] text-[#2DE0B0] hover:bg-[#2DE0B0] hover:text-[#0E6FFF] transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                >
                  + Add Ticket Type
                </button>
              </div>

              <div className="flex gap-4">
                <button
                  type="submit"
                  data-testid="submit-event-button"
                  className="px-8 py-3 btn-mint uppercase text-sm tracking-wide font-bold"
                >
                  Create Event
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-8 py-3 border border-white/20 text-[#ffffff] hover:border-white/60 transition-colors duration-200 uppercase text-sm tracking-wide font-medium"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Events List */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold text-[#ffffff] mb-6 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
            Events
          </h2>
          {loading && (
            <div className="text-center py-12">
              <div className="text-white/80 text-lg">Loading...</div>
            </div>
          )}
          {!loading && events.length === 0 && (
            <div className="text-center py-12 bg-white/10 border border-white/20 p-8">
              <p className="text-white/80 text-lg">No events created yet.</p>
            </div>
          )}
          {!loading && events.length > 0 && (
            <div className="space-y-4" data-testid="events-list">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="bg-white/10 border border-white/20 p-6 flex justify-between items-center"
                  data-testid={`event-item-${event.id}`}
                >
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-[#ffffff] mb-2 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                      {event.title}
                    </h3>
                    <div className="flex flex-wrap gap-4 text-sm text-white/80">
                      <div className="flex items-center gap-2">
                        <CalendarBlank size={16} weight="duotone" className="text-[#2DE0B0]" />
                        <span>{event.date} at {event.time}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={16} weight="duotone" className="text-[#2DE0B0]" />
                        <span>{event.venue}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteEvent(event.id)}
                    data-testid={`delete-event-${event.id}`}
                    className="px-4 py-2 text-[#ffd5d0] hover:bg-white/20 transition-colors duration-200 flex items-center gap-2"
                  >
                    <Trash size={20} weight="duotone" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bookings List */}
        <div>
          <h2 className="text-2xl font-bold text-[#ffffff] mb-6 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
            All Bookings
          </h2>
          {bookings.length === 0 ? (
            <div className="text-center py-12 bg-white/10 border border-white/20 p-8">
              <p className="text-white/80 text-lg">No bookings yet.</p>
            </div>
          ) : (
            <div className="space-y-4" data-testid="bookings-list">
              {bookings.map((booking) => (
                <div
                  key={booking.id}
                  className="bg-white/10 border border-white/20 p-6"
                  data-testid={`booking-item-${booking.id}`}
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-[#ffffff] mb-2 uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                        {booking.event_title}
                      </h3>
                      <div className="space-y-1 text-sm text-white/80">
                        <div>
                          Customer: {booking.user_id ? 'Registered User' : `${booking.guest_name} (${booking.guest_email})`}
                        </div>
                        <div>Seats: {booking.seats.map((s) => `${s.row}${s.number}`).join(', ')}</div>
                        <div>Ticket Type: {booking.ticket_type}</div>
                        <div>Booked: {new Date(booking.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-[#2DE0B0]">₹{booking.total_amount}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Volunteers List */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-[#ffffff] mb-6 uppercase tracking-tight flex items-center gap-3" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
            <HandHeart size={28} weight="duotone" className="text-[#2DE0B0]" />
            Volunteer Applications
          </h2>
          {volunteers.length === 0 ? (
            <div className="text-center py-12 glass-panel p-8">
              <p className="text-white/80 text-lg">No volunteer applications yet.</p>
            </div>
          ) : (
            <div className="space-y-4" data-testid="volunteers-list">
              {volunteers.map((v) => (
                <div
                  key={v.id}
                  className="glass-panel p-6"
                  data-testid={`volunteer-item-${v.id}`}
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
                    <div>
                      <h3 className="text-xl font-black text-white mb-1 tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
                        {v.name}
                      </h3>
                      <p className="text-sm text-[#2DE0B0] font-medium">{v.event_title}</p>
                    </div>
                    <div className="text-sm text-white/70 font-mono">
                      {new Date(v.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3 text-sm text-white/85 mb-3">
                    <div><span className="text-white/60 uppercase text-xs tracking-wide">Email:</span> {v.email}</div>
                    <div><span className="text-white/60 uppercase text-xs tracking-wide">Phone:</span> {v.phone}</div>
                    <div className="sm:col-span-2"><span className="text-white/60 uppercase text-xs tracking-wide">Availability:</span> {v.availability}</div>
                    <div className="sm:col-span-2"><span className="text-white/60 uppercase text-xs tracking-wide">Skills:</span> {v.skills}</div>
                  </div>
                  <div className="text-sm text-white/85 border-t border-white/15 pt-3">
                    <span className="text-white/60 uppercase text-xs tracking-wide block mb-1">Motivation</span>
                    <p className="leading-relaxed">{v.motivation}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;