import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, formatApiErrorDetail } from '../contexts/AuthContext';
import { User, Lock, Envelope } from '@phosphor-icons/react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0E6FFF] p-4">
      <div className="absolute inset-0 bg-texture" />
      <div className="w-full max-w-md bg-white/10 border border-white/20 p-8 relative z-10" data-testid="register-form">
        <h1 className="text-4xl font-bold mb-2 text-[#ffffff] uppercase tracking-tight" style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}>
          Create Account
        </h1>
        <p className="text-white/80 mb-8">Join us to book amazing events</p>

        {error && (
          <div className="bg-[#ffd5d0] bg-opacity-10 border border-[#ffd5d0] text-[#ffd5d0] p-3 mb-4 text-sm" data-testid="register-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">
              Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#003fa3]/60" size={20} weight="duotone" />
              <input
                data-testid="register-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-clean w-full pl-12 pr-4 py-3"
                placeholder="John Doe"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">
              Email
            </label>
            <div className="relative">
              <Envelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#003fa3]/60" size={20} weight="duotone" />
              <input
                data-testid="register-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-clean w-full pl-12 pr-4 py-3"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#ffffff] mb-2 uppercase tracking-wide">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#003fa3]/60" size={20} weight="duotone" />
              <input
                data-testid="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-clean w-full pl-12 pr-4 py-3"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
          </div>

          <button
            data-testid="register-submit-button"
            type="submit"
            disabled={loading}
            className="w-full btn-mint py-3 px-6 text-base font-bold uppercase tracking-wide disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-white/80">
          Already have an account?{' '}
          <Link to="/login" className="text-[#2DE0B0] hover:underline" data-testid="login-link">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;