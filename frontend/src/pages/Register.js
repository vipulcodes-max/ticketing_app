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
    <div className="min-h-screen flex items-center justify-center bg-[#0a0e1a] p-4">
      <div className="absolute inset-0 bg-texture" />
      <div className="w-full max-w-md bg-[#131a2b] border border-[#1c2540] p-8 relative z-10" data-testid="register-form">
        <h1 className="text-4xl font-bold mb-2 text-[#e6f4f1] uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
          Create Account
        </h1>
        <p className="text-[#94a3b8] mb-8">Join us to book amazing events</p>

        {error && (
          <div className="bg-[#ff3b30] bg-opacity-10 border border-[#ff3b30] text-[#ff3b30] p-3 mb-4 text-sm" data-testid="register-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[#e6f4f1] mb-2 uppercase tracking-wide">
              Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8]" size={20} weight="duotone" />
              <input
                data-testid="register-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#1c2540] border border-[#1c2540] text-[#e6f4f1] px-10 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                placeholder="John Doe"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#e6f4f1] mb-2 uppercase tracking-wide">
              Email
            </label>
            <div className="relative">
              <Envelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8]" size={20} weight="duotone" />
              <input
                data-testid="register-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#1c2540] border border-[#1c2540] text-[#e6f4f1] px-10 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                placeholder="you@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#e6f4f1] mb-2 uppercase tracking-wide">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8]" size={20} weight="duotone" />
              <input
                data-testid="register-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1c2540] border border-[#1c2540] text-[#e6f4f1] px-10 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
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
            className="w-full btn-primary py-3 px-6 text-base font-bold uppercase tracking-wide disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-[#94a3b8]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#3b82f6] hover:underline" data-testid="login-link">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;