import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, BookOpen, Plus, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime } from '../lib/api';
import type { AuditLogEntry, AuthUser, GovernmentService } from '../types';

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    citizens: number;
    officers: number;
    activeServices: number;
    totalServices: number;
    totalApplications: number;
    auditEvents: number;
  };
  users: AuthUser[];
  services: GovernmentService[];
  categories: Array<{ id: string; name: GovernmentService['category']; description: string }>;
  auditLogs: AuditLogEntry[];
}

export function AdminDashboardPage() {
  const { token, user, navigate } = useAuth();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<'services' | 'users' | 'audit'>('services');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // New Service form
  const [srvName, setSrvName] = useState('');
  const [srvCategory, setSrvCategory] = useState<GovernmentService['category']>('Education and Scholarships');
  const [srvDept, setSrvDept] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvElig, setSrvElig] = useState('');

  // New Officer form
  const [offName, setOffName] = useState('');
  const [offEmail, setOffEmail] = useState('');
  const [offPassword, setOffPassword] = useState('');
  const [offDept, setOffDept] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiRequest<AdminOverviewData>('/admin/overview', { token });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administrator console.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-red-700">
        Administrator authorization required.
      </div>
    );
  }

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setNotice('');
    try {
      await apiRequest('/admin/services', {
        method: 'POST',
        token,
        body: {
          name: srvName,
          category: srvCategory,
          department: srvDept,
          description: srvDesc,
          eligibilitySummary: srvElig,
        },
      });
      setSrvName('');
      setSrvDept('');
      setSrvDesc('');
      setSrvElig('');
      setNotice('New sample service published to Government Services Explorer.');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create service.');
    }
  };

  const handleToggleService = async (serviceId: string) => {
    if (!token) return;
    await apiRequest(`/admin/services/${serviceId}/toggle`, { method: 'PATCH', token });
    await loadAdminData();
  };

  const handleCreateOfficer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError('');
    setNotice('');
    try {
      await apiRequest('/admin/officers', {
        method: 'POST',
        token,
        body: {
          name: offName,
          email: offEmail,
          password: offPassword,
          department: offDept,
        },
      });
      setOffName('');
      setOffEmail('');
      setOffPassword('');
      setOffDept('');
      setNotice('Demo officer account created.');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create officer account.');
    }
  };

  const handleToggleUser = async (userId: string) => {
    if (!token) return;
    await apiRequest(`/admin/users/${userId}/toggle`, { method: 'PATCH', token });
    await loadAdminData();
  };

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <ShieldCheck className="w-4 h-4" />
            <span>Platform Governance &amp; Audit Console</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Administrator Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Manage sample government services, service categories, officer accounts, demo users, and system audit logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/officer/analytics')}
            className="px-3.5 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-[#12B8A6]" />
            <span>Government Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/knowledge')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[#101C35] text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#0D8A7C]" />
            <span>Knowledge Hub</span>
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-[#0D8A7C] font-medium">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* Platform Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Users', value: data?.stats.totalUsers ?? 0 },
          { label: 'Citizens', value: data?.stats.citizens ?? 0 },
          { label: 'Officers', value: data?.stats.officers ?? 0 },
          { label: 'Active Services', value: data?.stats.activeServices ?? 0 },
          { label: 'Applications', value: data?.stats.totalApplications ?? 0 },
          { label: 'Audit Events', value: data?.stats.auditEvents ?? 0 },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{stat.label}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#101C35] tabular-nums">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-xl w-fit">
        {[
          { id: 'services' as const, label: 'Services & Categories' },
          { id: 'users' as const, label: 'Users & Officers' },
          { id: 'audit' as const, label: 'System Audit Log' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === t.id ? 'bg-[#101C35] text-white' : 'text-slate-600 hover:text-[#101C35]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading || !data ? (
        <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">Loading...</div>
      ) : activeTab === 'services' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
                Sample Government Services ({data.services.length})
              </h2>
              <div className="divide-y divide-slate-200 mt-2">
                {data.services.map((s) => (
                  <div key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 font-mono">
                        {s.code} · {s.category}
                      </div>
                      <div className="text-sm font-bold text-[#101C35] truncate">{s.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleService(s.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 ${
                        s.isActive
                          ? 'border-teal-200 bg-teal-50 text-[#0D8A7C]'
                          : 'border-slate-300 bg-slate-100 text-slate-600'
                      }`}
                    >
                      {s.isActive ? 'Active (Disable)' : 'Inactive (Enable)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-display text-base font-bold text-[#101C35] pb-3 border-b border-slate-200">
                Application Categories ({data.categories.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                {data.categories.map((cat) => (
                  <div key={cat.id} className="p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200">
                    <div className="text-xs font-bold text-[#101C35]">{cat.name}</div>
                    <div className="text-[11px] text-slate-600 mt-1">{cat.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleCreateService}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-bold text-[#101C35]">Add Sample Government Service</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Name</label>
              <input
                type="text"
                required
                value={srvName}
                onChange={(e) => setSrvName(e.target.value)}
                placeholder="e.g., Rural Digital Literacy Grant"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={srvCategory}
                onChange={(e) => setSrvCategory(e.target.value as GovernmentService['category'])}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sample Department</label>
              <input
                type="text"
                value={srvDept}
                onChange={(e) => setSrvDept(e.target.value)}
                placeholder="Department of Civic Skills (Sample)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={srvDesc}
                onChange={(e) => setSrvDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sample Eligibility Summary</label>
              <input
                type="text"
                value={srvElig}
                onChange={(e) => setSrvElig(e.target.value)}
                placeholder="Sample Rule: Verified Citizen ID required"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Sample Service</span>
            </button>
          </form>
        </div>
      ) : activeTab === 'users' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
              Demo Citizen &amp; Officer Accounts
            </h2>
            <div className="divide-y divide-slate-200 mt-2">
              {data.users.map((u) => (
                <div key={u.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#101C35] truncate">{u.name}</div>
                    <div className="text-xs text-slate-500">
                      <span className="capitalize font-semibold text-[#0D8A7C]">{u.role}</span> ·{' '}
                      <span className="font-mono">{u.email}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleUser(u.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer shrink-0 ${
                      u.isActive
                        ? 'border-teal-200 bg-teal-50 text-[#0D8A7C]'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {u.isActive ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateOfficer}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-lg font-bold text-[#101C35]">Add Demo Officer Account</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Officer Name</label>
              <input
                type="text"
                required
                value={offName}
                onChange={(e) => setOffName(e.target.value)}
                placeholder="e.g., Meenakshi Verma"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Officer Email</label>
              <input
                type="email"
                required
                value={offEmail}
                onChange={(e) => setOffEmail(e.target.value)}
                placeholder="officer.verma@demo.civinexa.org"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <input
                type="text"
                value={offDept}
                onChange={(e) => setOffDept(e.target.value)}
                placeholder="Welfare Directorate (Sample)"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={offPassword}
                onChange={(e) => setOffPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Officer Account</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
            System Activity &amp; Audit Log
          </h2>
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4">Timestamp</th>
                  <th className="py-2.5 pr-4">Actor</th>
                  <th className="py-2.5 pr-4">Action</th>
                  <th className="py-2.5">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data.auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 pr-4 font-mono text-slate-500 whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#101C35] whitespace-nowrap">
                      {log.actorName} ({log.actorRole})
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#0D8A7C] whitespace-nowrap">{log.action}</td>
                    <td className="py-3 text-slate-600">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
