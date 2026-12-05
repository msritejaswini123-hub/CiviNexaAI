import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileCheck2,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime, formatStageLabel } from '../lib/api';
import type { ApplicationRecord, CitizenProfile, NotificationItem } from '../types';

export function CitizenDashboardPage() {
  const { user, token, navigate, refreshUser } = useAuth();
  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [completeness, setCompleteness] = useState<number>(0);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      apiRequest<{ profile: CitizenProfile; completeness: number }>('/passport', { token }),
      apiRequest<{ applications: ApplicationRecord[] }>('/applications', { token }),
      apiRequest<{ notifications: NotificationItem[] }>('/notifications', { token }),
    ])
      .then(([passportRes, appsRes, notifRes]) => {
        setProfile(passportRes.profile);
        setCompleteness(passportRes.completeness);
        setApplications(appsRes.applications);
        setNotifications(notifRes.notifications);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load dashboard.'))
      .finally(() => setLoading(false));
  }, [token]);

  const markRead = async (id: string) => {
    if (!token) return;
    await apiRequest(`/notifications/${id}/read`, { method: 'POST', token });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await refreshUser();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* Welcome & Citizen Passport Summary */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="text-xs font-semibold text-[#0D8A7C]">
            Citizen Passport · {profile?.passportCode || 'Active'}
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Welcome back, {user?.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
            Manage your reusable profile, check application readiness before submitting, and follow every officer update in real time.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 shrink-0">
          <div className="px-5 py-3 rounded-xl bg-[#F4F7FA] border border-slate-200">
            <div className="text-xs text-slate-500">Passport Completeness</div>
            <div className="font-mono text-2xl font-bold text-[#101C35] tabular-nums">{completeness}%</div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/citizen/passport')}
            className="px-5 py-3 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <UserCheck className="w-4 h-4" />
            <span>Open Citizen Passport</span>
          </button>
        </div>
      </div>

      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <button
          type="button"
          onClick={() => navigate('/guidance')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#12B8A6] transition-colors cursor-pointer"
        >
          <Sparkles className="w-5 h-5 text-[#0D8A7C]" />
          <div className="mt-3 text-base font-bold text-[#101C35]">Smart Guidance Wizard</div>
          <p className="mt-1 text-xs text-slate-600">
            Step-by-step discovery, Passport consent review, OCR checklist &amp; guided filing.
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/services')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#12B8A6] transition-colors cursor-pointer"
        >
          <Compass className="w-5 h-5 text-[#0D8A7C]" />
          <div className="mt-3 text-base font-bold text-[#101C35]">Scheme Recommendations</div>
          <p className="mt-1 text-xs text-slate-600">
            Inspect tailored sample services matched against your saved Passport details.
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/grievances')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#12B8A6] transition-colors cursor-pointer"
        >
          <ShieldAlert className="w-5 h-5 text-[#0D8A7C]" />
          <div className="mt-3 text-base font-bold text-[#101C35]">AI Grievance Redressal</div>
          <p className="mt-1 text-xs text-slate-600">
            Submit EN/TE issues with AI categorization, routing, and live tracking.
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/appointments')}
          className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#12B8A6] transition-colors cursor-pointer"
        >
          <CalendarClock className="w-5 h-5 text-[#0D8A7C]" />
          <div className="mt-3 text-base font-bold text-[#101C35]">Desk Appointments</div>
          <p className="mt-1 text-xs text-slate-600">
            Reserve or reschedule verification slots and track upcoming reminders.
          </p>
        </button>
      </div>

      {/* Assistant & Tracker Secondary Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => navigate('/assistant')}
          className="text-left bg-white border border-slate-200 rounded-xl px-5 py-4 hover:border-[#12B8A6] flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Bot className="w-5 h-5 text-[#0D8A7C] shrink-0" />
            <div>
              <div className="text-sm font-bold text-[#101C35]">CiviNexa Bilingual Assistant</div>
              <div className="text-xs text-slate-500">Voice &amp; chat guidance in English or తెలుగు</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => navigate('/tracker')}
          className="text-left bg-white border border-slate-200 rounded-xl px-5 py-4 hover:border-[#12B8A6] flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <FileCheck2 className="w-5 h-5 text-[#0D8A7C] shrink-0" />
            <div>
              <div className="text-sm font-bold text-[#101C35]">7-Stage Application Tracker</div>
              <div className="text-xs text-slate-500">Check live status and required citizen actions</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </div>

      {/* Applications & Notifications Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="font-display text-lg font-bold text-[#101C35]">My Applications</h2>
              <p className="text-xs text-slate-500">Draft readiness checks and submitted applications</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="px-4 py-2 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer whitespace-nowrap"
            >
              New Application
            </button>
          </div>

          {applications.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-600">You have not started any service applications yet.</p>
              <button
                type="button"
                onClick={() => navigate('/apply/srv_scholarship')}
                className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Apply for Sample State Scholarship</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 mt-2">
              {applications.map((app) => (
                <div key={app.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#101C35]">{app.trackingId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{app.serviceCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span>Updated {formatDateTime(app.lastUpdatedAt)}</span>
                    </div>
                    <div className="mt-1 text-sm font-bold text-[#101C35] truncate">{app.serviceName}</div>
                    <div className="mt-1 text-xs font-medium text-[#0D8A7C]">
                      Status: {formatStageLabel(app.currentStage)}
                      {app.readiness ? ` · Readiness ${app.readiness.completenessPercentage}%` : ''}
                    </div>
                    {app.requiredCitizenAction && (
                      <div className="mt-1.5 text-xs text-amber-700 font-medium">
                        Action needed: {app.requiredCitizenAction}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/applications/${app.id}/readiness`)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      Readiness Report
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/applications/${app.id}/tracker`)}
                      className="px-3 py-1.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] cursor-pointer whitespace-nowrap"
                    >
                      Track Journey
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#0D8A7C]" />
              <h2 className="font-display text-lg font-bold text-[#101C35]">Notifications</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/citizen/notifications')}
              className="text-xs font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
            >
              Open Center
            </button>
          </div>

          {notifications.length === 0 ? (
            <p className="py-8 text-xs text-slate-500 text-center">No notifications right now.</p>
          ) : (
            <div className="divide-y divide-slate-200 mt-2">
              {notifications.map((n) => (
                <div key={n.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`text-xs font-bold ${n.isRead ? 'text-slate-600' : 'text-[#101C35]'}`}>
                      {n.title}
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="text-[11px] font-semibold text-[#0D8A7C] hover:underline shrink-0 cursor-pointer"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    {n.isRead && <CheckCircle2 className="w-3 h-3 text-slate-400" />}
                    <span>{formatDateTime(n.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
