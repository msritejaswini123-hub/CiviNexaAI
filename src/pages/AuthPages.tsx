import React, { useEffect, useState } from 'react';
import { ArrowRight, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { AuthUser } from '../types';

export function CitizenRegisterPage() {
  const { setSession, navigate } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'te'>('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/register', {
        method: 'POST',
        body: { name, email, password, phone, district, preferredLanguage },
      });
      setSession(res.token, res.user);
      navigate('/citizen/passport');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-8">
        <div className="text-xs font-semibold text-[#0D8A7C]">Citizen Onboarding</div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#101C35]">Create Your Citizen Account</h1>
        <p className="mt-2 text-sm text-slate-600">
          Register once to build your reusable Citizen Passport and track every application in one place.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ravi Kumar"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ravi@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9849012345"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
              <input
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g., Hanamkonda"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Language</label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'te')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a password"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Creating Account...' : 'Create Citizen Account'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>Already registered?</span>
          <button
            type="button"
            onClick={() => navigate('/citizen/login')}
            className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
          >
            Sign in to Citizen Portal →
          </button>
        </div>
      </div>
    </div>
  );
}

export function CitizenLoginPage() {
  const { setSession, demoSignIn, navigate } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: { email, password, expectedRole: 'citizen' },
      });
      setSession(res.token, res.user);
      navigate('/citizen/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoPersona = async (persona: 'ravi' | 'ananya') => {
    setError('');
    setLoading(true);
    try {
      await demoSignIn(persona);
      navigate('/citizen/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-8">
        <div className="text-xs font-semibold text-[#0D8A7C]">Citizen Portal</div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#101C35]">Citizen Sign In</h1>
        <p className="mt-2 text-sm text-slate-600">
          Access your Citizen Passport, run readiness checks, and track active applications.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="citizen@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>New citizen?</span>
          <button
            type="button"
            onClick={() => navigate('/citizen/register')}
            className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
          >
            Register Citizen Account →
          </button>
        </div>
      </div>

      {/* Demo Citizen Personas */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div>
          <div className="text-xs font-semibold text-[#0D8A7C]">Hackathon Sample Profiles</div>
          <h2 className="mt-1 text-lg font-bold text-[#101C35]">One-Click Demo Sign-In</h2>
          <p className="mt-1 text-xs text-slate-600">
            Step directly into fictional sample accounts to demonstrate the end-to-end workflow.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            {!avatarError ? (
              <img
                src="/src/assets/images/citizen_ravi_avatar_1796484465697.jpg"
                alt="Ravi Kumar sample citizen avatar"
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#101C35] text-white flex items-center justify-center font-bold text-sm shrink-0">
                RK
              </div>
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#101C35]">Ravi Kumar (Sample Citizen)</div>
              <div className="text-xs text-slate-600 truncate">B.Tech Student · Missing Income Cert Demo</div>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDemoPersona('ravi')}
            className="w-full py-2 px-4 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue as Ravi Kumar</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
          <div>
            <div className="text-sm font-bold text-[#101C35]">Ananya Reddy (Sample Citizen)</div>
            <div className="text-xs text-slate-600">Has 3 tracked applications across review stages</div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleDemoPersona('ananya')}
            className="w-full py-2 px-4 rounded-lg border border-slate-300 bg-white text-[#101C35] text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Continue as Ananya Reddy
          </button>
        </div>
      </div>
    </div>
  );
}

export function OfficerLoginPage() {
  const { setSession, demoSignIn, navigate } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/login', {
        method: 'POST',
        body: { email, password, expectedRole: 'officer' },
      });
      setSession(res.token, res.user);
      navigate('/officer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Officer sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoOfficer = async () => {
    setError('');
    setLoading(true);
    try {
      await demoSignIn('officer');
      navigate('/officer/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-8">
        <div className="text-xs font-semibold text-[#0D8A7C]">Administration Portal</div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#101C35]">Government Officer Login</h1>
        <p className="mt-2 text-sm text-slate-600">
          Review submitted applications, verify citizen documents, request corrections, and record human decisions.
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Officer Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="officer.rao@demo.civinexa.org"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter officer password"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 cursor-pointer"
          >
            {loading ? 'Signing In...' : 'Sign In to Officer Console'}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="text-xs font-semibold text-[#0D8A7C]">Demo Officer Account</div>
        <div className="flex items-center gap-3">
          {!avatarError ? (
            <img
              src="/src/assets/images/officer_portrait_avatar_1796484466369.jpg"
              alt="Officer Rajeshwar Rao sample profile"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#101C35] text-white flex items-center justify-center font-bold">
              RR
            </div>
          )}
          <div>
            <div className="text-sm font-bold text-[#101C35]">Rajeshwar Rao</div>
            <div className="text-xs text-slate-600">Higher Education &amp; Student Welfare (Sample)</div>
          </div>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          AI assists officers with readiness summaries, while every approval, rejection, and correction request remains human-authorized.
        </p>
        <button
          type="button"
          disabled={loading}
          onClick={handleDemoOfficer}
          className="w-full py-2.5 px-4 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <UserCheck className="w-4 h-4" />
          <span>Demo Sign-In: Officer Rajeshwar Rao</span>
        </button>
      </div>
    </div>
  );
}

export function AdminLoginPage() {
  const { setSession, navigate } = useAuth();
  const [status, setStatus] = useState<{
    configuredByEnv: boolean;
    claimed: boolean;
    requiresSetup: boolean;
  } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ configuredByEnv: boolean; claimed: boolean; requiresSetup: boolean }>('/auth/admin-status')
      .then(setStatus)
      .catch(() => setStatus({ configuredByEnv: false, claimed: false, requiresSetup: true }));
  }, []);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (passcode.trim().length < 8) {
      setError('Administrator passcode must be at least 8 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setError('Passcodes do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/admin-claim', {
        method: 'POST',
        body: { passcode: passcode.trim() },
      });
      setSession(res.token, res.user);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to configure administrator passcode.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/admin-login', {
        method: 'POST',
        body: { passcode: passcode.trim() },
      });
      setSession(res.token, res.user);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid administrator passcode.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
          <ShieldCheck className="w-4 h-4" />
          <span>Platform Governance</span>
        </div>

        {status === null ? (
          <div className="py-8 text-sm text-slate-500">Checking administrator setup status...</div>
        ) : status.requiresSetup ? (
          <>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#101C35]">
              First-Run Administrator Setup
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              No server passcode is configured yet. Choose an administrator passcode (minimum 8 characters) to claim and protect the Administrator Console.
            </p>
            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
            )}
            <form onSubmit={handleClaim} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Create Admin Passcode</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Passcode</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Configuring...' : 'Claim & Open Administrator Console'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#101C35]">Administrator Sign In</h1>
            <p className="mt-2 text-sm text-slate-600">
              Enter your administrator passcode to manage services, officer accounts, users, and audit logs.
            </p>
            {error && (
              <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
            )}
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Administrator Passcode</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter administrator passcode"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Sign In as Administrator'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
