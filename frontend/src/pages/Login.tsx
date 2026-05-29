import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User as UserIcon, Shield, ArrowRight, RefreshCw, KeyRound } from 'lucide-react';

export const Login: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  // Tab: 'login' | 'register' | 'forgot' | 'reset'
  const [view, setView] = useState<'login' | 'register' | 'forgot' | 'reset'>('login');
  
  // Login Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register Form States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('Operations Manager');
  const [regRegion, setRegRegion] = useState('Global');

  // Recovery States
  const [recoverEmail, setRecoverEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Status handlers
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await register({
        name: regName,
        email: regEmail,
        password: regPassword,
        role: regRole,
        assigned_region: regRegion
      });
      setInfo('Account registered successfully! You can now log in.');
      setView('login');
      // Autofill email for user convenience
      setEmail(regEmail);
      setPassword(regPassword);
    } catch (err: any) {
      setError(err.message || 'Registration failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const res = await apiForgotMock(recoverEmail);
      setInfo(res.message);
      if (res.resetToken) {
        setResetToken(res.resetToken);
        setView('reset');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to submit recovery request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await apiResetMock(recoverEmail, resetToken, newPassword);
      setInfo('Password reset successfully! You can now log in.');
      setView('login');
    } catch (err: any) {
      setError(err.message || 'Reset failed.');
    } finally {
      setLoading(false);
    }
  };

  // Mock API methods for recovery flow in UI
  const apiForgotMock = async (email: string) => {
    // In actual code we query the forgot-password api
    const res = await fetch('http://localhost:5000/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    if (!res.ok) throw new Error('Password recovery request failed');
    return res.json();
  };

  const apiResetMock = async (email: string, token: string, newPassword: any) => {
    const res = await fetch('http://localhost:5000/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, token, newPassword })
    });
    if (!res.ok) throw new Error('Password reset failed');
    return res.json();
  };

  // Fast login helper for reviewer
  const handleFastLogin = (role: string) => {
    const creds: Record<string, string> = {
      'Super Admin': 'admin@cargolink.com',
      'Operations Manager': 'ops@cargolink.com',
      'Regional Manager': 'regional@cargolink.com',
      'Partner User': 'partner@cargolink.com',
      'Viewer': 'viewer@cargolink.com',
    };
    const pw: Record<string, string> = {
      'Super Admin': 'admin123',
      'Operations Manager': 'ops123',
      'Regional Manager': 'regional123',
      'Partner User': 'partner123',
      'Viewer': 'viewer123',
    };
    
    setEmail(creds[role]);
    setPassword(pw[role]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-aviation-950 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      
      {/* Decorative Blur Spheres */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-aviation-500/10 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />

      <div className="w-full max-w-5xl grid md:grid-cols-12 gap-8 z-10">
        
        {/* LEFT COLUMN: HERO PANEL */}
        <div className="md:col-span-5 flex flex-col justify-between text-silver-300 p-6 md:p-10 bg-aviation-900/40 rounded-2xl border border-aviation-900/60 backdrop-blur-md">
          <div>
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-accent-gradient flex items-center justify-center font-extrabold text-3xl text-white shadow-lg">C</div>
              <span className="font-extrabold text-2xl tracking-tight text-white">CargoLink <span className="text-aviation-400">Pro</span></span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-tight mb-4">
              Air Cargo Partner Management Platform
            </h1>
            <p className="text-sm text-silver-400 leading-relaxed">
              Consolidate capacity allocations, index fuel matrices, audit handle compliance, and automate document reviews from a unified, enterprise interface.
            </p>
          </div>

          <div className="mt-8 pt-8 border-t border-aviation-800">
            <h4 className="text-xs font-bold text-aviation-400 uppercase tracking-widest mb-3">Seeded User Roles (Local Testing)</h4>
            <div className="space-y-1">
              {['Super Admin', 'Operations Manager', 'Regional Manager', 'Partner User', 'Viewer'].map((role) => (
                <button
                  key={role}
                  onClick={() => handleFastLogin(role)}
                  className="flex items-center justify-between w-full text-left text-xs px-3 py-2 rounded-lg hover:bg-aviation-800/50 hover:text-white transition-colors"
                >
                  <span className="font-medium text-silver-300">{role}</span>
                  <span className="text-aviation-400 font-mono text-[10px]">Auto Fill</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DYNAMIC FORM */}
        <div className="md:col-span-7 bg-white rounded-2xl border border-silver-200 shadow-glass p-8 md:p-10 flex flex-col justify-center">
          
          {/* Form Header */}
          <div className="mb-6">
            <h3 className="text-2xl font-bold text-silver-900">
              {view === 'login' && 'Sign in to CargoLink Pro'}
              {view === 'register' && 'Create Enterprise Account'}
              {view === 'forgot' && 'Reset your password'}
              {view === 'reset' && 'Create new password'}
            </h3>
            <p className="text-sm text-silver-500 mt-1">
              {view === 'login' && "Enter your credentials to access the logistics dashboard."}
              {view === 'register' && 'Set up credentials and region scope details.'}
              {view === 'forgot' && 'Provide your registered email to receive a recovery token.'}
              {view === 'reset' && 'Provide your email, token, and a secure password.'}
            </p>
          </div>

          {/* Feedback alerts */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl text-sm border border-red-100 font-medium">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-xl text-sm border border-emerald-100 font-medium">
              {info}
            </div>
          )}

          {/* DYNAMIC FORMS */}
          {view === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Corporate Email</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="w-5 h-5 text-silver-400" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@cargolink.com"
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-900"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-xs font-bold text-silver-700 uppercase">Password</label>
                  <button
                    type="button"
                    onClick={() => setView('forgot')}
                    className="text-xs text-aviation-600 hover:text-aviation-800 font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="w-5 h-5 text-silver-400" />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-900"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-aviation-950 text-white font-semibold py-3 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium flex items-center justify-center space-x-2 disabled:bg-silver-400 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Enter CargoLink Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {view === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Full Name</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <UserIcon className="w-5 h-5 text-silver-400" />
                    </span>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Corporate Email</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="w-5 h-5 text-silver-400" />
                    </span>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="jane@cargolink.com"
                      className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-900"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Security Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="w-5 h-5 text-silver-400" />
                  </span>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-900"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-silver-700 uppercase mb-2">System Role</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Shield className="w-5 h-5 text-silver-400" />
                    </span>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value)}
                      className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-800"
                    >
                      <option>Super Admin</option>
                      <option>Operations Manager</option>
                      <option>Regional Manager</option>
                      <option>Partner User</option>
                      <option>Viewer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Scope Region</label>
                  <select
                    value={regRegion}
                    onChange={(e) => setRegRegion(e.target.value)}
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-aviation-500 focus:bg-white transition-all text-silver-800"
                  >
                    <option>Global</option>
                    <option>Americas</option>
                    <option>Europe</option>
                    <option>APAC</option>
                    <option>Middle East</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-aviation-950 text-white font-semibold py-3 rounded-xl hover:bg-aviation-900 transition-colors shadow-premium flex items-center justify-center space-x-2"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <span>Register Account</span>}
              </button>
            </form>
          )}

          {view === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Registered Email</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="w-5 h-5 text-silver-400" />
                  </span>
                  <input
                    type="email"
                    required
                    value={recoverEmail}
                    onChange={(e) => setRecoverEmail(e.target.value)}
                    placeholder="name@cargolink.com"
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-aviation-950 text-white font-semibold py-3 rounded-xl hover:bg-aviation-900 transition-colors"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <span>Send Recovery Instructions</span>}
              </button>
            </form>
          )}

          {view === 'reset' && (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-silver-700 uppercase mb-2">Verification Code</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <KeyRound className="w-5 h-5 text-silver-400" />
                  </span>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Enter the mock token"
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-silver-700 uppercase mb-2">New Security Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Lock className="w-5 h-5 text-silver-400" />
                  </span>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-silver-50 border border-silver-200 rounded-xl py-3 pl-10 pr-4 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-aviation-950 text-white font-semibold py-3 rounded-xl hover:bg-aviation-900 transition-colors"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <span>Update Password</span>}
              </button>
            </form>
          )}

          {/* Bottom Switcher */}
          <div className="mt-8 pt-6 border-t border-silver-100 text-center text-sm text-silver-500">
            {view === 'login' ? (
              <>
                New to CargoLink?{' '}
                <button onClick={() => setView('register')} className="text-aviation-600 hover:text-aviation-800 font-bold hover:underline">
                  Create an account
                </button>
              </>
            ) : (
              <button onClick={() => setView('login')} className="text-aviation-600 hover:text-aviation-800 font-bold hover:underline">
                Back to Sign In
              </button>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
