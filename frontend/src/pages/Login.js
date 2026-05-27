import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth, formatApiErrorDetail } from '../contexts/AuthContext';
import { Lock, Envelope } from '@phosphor-icons/react';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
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
      <div className="w-full max-w-md bg-[#131a2b] border border-[#1c2540] p-8 relative z-10" data-testid="login-form">
        <h1 className="text-4xl font-bold mb-2 text-[#e6f4f1] uppercase tracking-tight" style={{ fontFamily: 'Cabinet Grotesk, sans-serif' }}>
          Sign In
        </h1>
        <p className="text-[#94a3b8] mb-8">Welcome back to the platform</p>

        {error && (
          <div className="bg-[#ff3b30] bg-opacity-10 border border-[#ff3b30] text-[#ff3b30] p-3 mb-4 text-sm" data-testid="login-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[#e6f4f1] mb-2 uppercase tracking-wide">
              Email
            </label>
            <div className="relative">
              <Envelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#94a3b8]" size={20} weight="duotone" />
              <input
                data-testid="login-email-input"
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
                data-testid="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#1c2540] border border-[#1c2540] text-[#e6f4f1] px-10 py-3 focus:outline-none focus:ring-2 focus:ring-[#3b82f6]"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            data-testid="login-submit-button"
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 px-6 text-base font-bold uppercase tracking-wide disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-[#94a3b8]">
          Don't have an account?{' '}
          <Link to="/register" className="text-[#3b82f6] hover:underline" data-testid="register-link">
            Create Account
          </Link>
        </p>

        <p className="mt-4 text-center">
          <Link to="/" className="text-[#5eead4] hover:underline text-sm" data-testid="guest-checkout-link">
            Continue as Guest
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;