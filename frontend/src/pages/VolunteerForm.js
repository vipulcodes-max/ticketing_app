import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { ArrowLeft, HandHeart, PaperPlaneTilt } from '@phosphor-icons/react';
import { formatApiErrorDetail } from '../contexts/AuthContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const VolunteerForm = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    motivation: '',
    availability: '',
    skills: '',
  });

  const fetchEvent = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/events/${eventId}`);
      setEvent(res.data);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Volunteer form: failed to load event', error);
      }
      // Non-blocking: form still works without the event header
    }
  }, [eventId]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`${API}/volunteers`, { event_id: eventId, ...form });
      setSubmitted(true);
      toast.success('Application submitted! We\'ll be in touch.');
    } catch (error) {
      toast.error(formatApiErrorDetail(error.response?.data?.detail) || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0E6FFF] relative overflow-hidden flex items-center justify-center p-4" data-testid="volunteer-success">
        <div className="mint-blob" style={{ width: '500px', height: '500px', top: '-150px', right: '-100px' }} />
        <div className="glass-panel p-10 max-w-lg w-full text-center relative z-10">
          <HandHeart size={72} weight="duotone" className="text-[#2DE0B0] mx-auto mb-4" />
          <h1 className="text-4xl font-black text-white mb-3 tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
            Thanks for stepping up.
          </h1>
          <p className="text-white/90 mb-8">
            We've received your application{event ? ` for ${event.title}` : ''}. The organizers will reach out via email if you're a match.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/" className="btn-mint flex-1 px-6 py-3 uppercase text-sm tracking-wide" data-testid="volunteer-home-link">
              Back to Home
            </Link>
            <Link to={`/event/${eventId}`} className="btn-ghost flex-1 px-6 py-3 uppercase text-sm tracking-wide">
              View Event
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0E6FFF] relative overflow-hidden" data-testid="volunteer-form-page">
      <div className="mint-blob" style={{ width: '500px', height: '500px', top: '-150px', right: '-100px' }} />

      <header className="relative z-10 border-b border-white/20 bg-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => navigate(`/event/${eventId}`)}
            data-testid="volunteer-back-button"
            className="flex items-center gap-2 text-white hover:text-[#2DE0B0] transition-colors duration-200"
          >
            <ArrowLeft size={24} weight="duotone" />
            <span className="uppercase text-sm tracking-wide font-medium">Back to Event</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <p className="text-sm uppercase tracking-widest text-[#2DE0B0] font-bold mb-2">Join the crew</p>
          <h1 className="text-5xl lg:text-6xl font-black text-white mb-4 tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }} data-testid="volunteer-title">
            Volunteer with us
          </h1>
          {event && (
            <p className="text-lg text-white/90">
              For <span className="font-bold text-[#2DE0B0]">{event.title}</span> · {event.date} at {event.venue}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="glass-panel p-8 space-y-5" data-testid="volunteer-form">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-bold text-white mb-2 uppercase tracking-wide">Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                data-testid="volunteer-name-input"
                required
                className="input-clean w-full px-5 py-3"
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-white mb-2 uppercase tracking-wide">Phone</label>
              <input
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                data-testid="volunteer-phone-input"
                required
                className="input-clean w-full px-5 py-3"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-white mb-2 uppercase tracking-wide">Email</label>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              data-testid="volunteer-email-input"
              required
              className="input-clean w-full px-5 py-3"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-white mb-2 uppercase tracking-wide">Availability dates</label>
            <input
              name="availability"
              value={form.availability}
              onChange={handleChange}
              data-testid="volunteer-availability-input"
              required
              className="input-clean w-full px-5 py-3"
              placeholder="e.g., Dec 14 evening + Dec 15 full day"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-white mb-2 uppercase tracking-wide">Your skills</label>
            <input
              name="skills"
              value={form.skills}
              onChange={handleChange}
              data-testid="volunteer-skills-input"
              required
              className="input-clean w-full px-5 py-3"
              placeholder="e.g., crowd management, photography, first-aid"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-white mb-2 uppercase tracking-wide">Why volunteer?</label>
            <textarea
              name="motivation"
              value={form.motivation}
              onChange={handleChange}
              data-testid="volunteer-motivation-input"
              required
              rows={4}
              className="input-clean w-full px-5 py-3"
              style={{ borderRadius: '20px' }}
              placeholder="Tell us in a few sentences what draws you to this event"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            data-testid="volunteer-submit-button"
            className="btn-mint w-full py-4 uppercase text-sm tracking-wide flex items-center justify-center gap-2"
          >
            <PaperPlaneTilt size={20} weight="bold" />
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      </main>
    </div>
  );
};

export default VolunteerForm;
