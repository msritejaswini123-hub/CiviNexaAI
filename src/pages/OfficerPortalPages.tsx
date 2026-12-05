import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Eye,
  FileText,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime, formatStageLabel } from '../lib/api';
import type {
  ApplicationRecord,
  ApplicationStatusEvent,
  CitizenDocument,
  GovernmentService,
  OfficerRemark,
  ReadinessReport,
} from '../types';

interface OfficerDashboardResponse {
  stats: {
    totalApplications: number;
    pendingSubmission: number;
    inOfficerReview: number;
    correctionRequired: number;
    completed: number;
  };
  charts: {
    byCategory: Array<{ category: string; count: number }>;
    byStatus: Array<{ label: string; value: number }>;
  };
  applications: ApplicationRecord[];
  services: GovernmentService[];
}

export function OfficerDashboardPage() {
  const { token, user, navigate } = useAuth();
  const [data, setData] = useState<OfficerDashboardResponse | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (serviceFilter !== 'all') params.set('serviceId', serviceFilter);

      const res = await apiRequest<OfficerDashboardResponse>(`/officer/dashboard?${params.toString()}`, {
        token,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load officer dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, search, statusFilter, serviceFilter]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (!user || (user.role !== 'officer' && user.role !== 'admin')) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-red-700">
        Officer authorization required.
      </div>
    );
  }

  const maxCategoryCount = Math.max(1, ...(data?.charts.byCategory.map((c) => c.count) || [1]));
  const maxStatusCount = Math.max(1, ...(data?.charts.byStatus.map((s) => s.value) || [1]));

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#0D8A7C]">
            Module 5 · Human-Supervised Administration Console
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Smart Government Officer Dashboard
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Review pre-checked submissions, inspect readiness summaries, and record human decisions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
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
            onClick={() => navigate('/grievances')}
            className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[#101C35] text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4 text-[#0D8A7C]" />
            <span>Grievance Queue</span>
          </button>
          <div className="text-xs text-slate-500">
            Officer: <strong className="text-[#101C35]">{user.name}</strong>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: 'Total Applications', value: data?.stats.totalApplications ?? 0 },
          { label: 'Submitted Queue', value: data?.stats.pendingSubmission ?? 0 },
          { label: 'Officer Review', value: data?.stats.inOfficerReview ?? 0 },
          { label: 'Corrections Needed', value: data?.stats.correctionRequired ?? 0 },
          { label: 'Completed (Demo)', value: data?.stats.completed ?? 0 },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">{kpi.label}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#101C35] tabular-nums">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Analytics Charts */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#101C35]">
              Applications by Workflow Stage
            </h2>
            <div className="space-y-3">
              {data.charts.byStatus.map((item) => (
                <div key={item.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">{item.label}</span>
                    <span className="font-mono font-bold text-[#101C35] tabular-nums">{item.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#101C35] rounded-full transition-all"
                      style={{ width: `${Math.round((item.value / maxStatusCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#101C35]">
              Submissions by Service Category
            </h2>
            <div className="space-y-3">
              {data.charts.byCategory.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">{item.category}</span>
                    <span className="font-mono font-bold text-[#0D8A7C] tabular-nums">{item.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#12B8A6] rounded-full transition-all"
                      style={{ width: `${Math.round((item.count / maxCategoryCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search, Filters & Queue Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-[#101C35]">Application Review Queue</h2>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, citizen, service..."
                className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs bg-white w-56"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="submitted">Submitted (Ready for Review)</option>
              <option value="officer_review">In Officer Review</option>
              <option value="correction_required">Correction Required</option>
              <option value="final_decision_approved">Approved (Demo)</option>
              <option value="final_decision_rejected">Rejected (Demo)</option>
            </select>

            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white max-w-[220px]"
            >
              <option value="all">All Services</option>
              {(data?.services || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-xs text-slate-500">Loading queue...</div>
        ) : !data || data.applications.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No submitted applications match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 pr-4">Tracking ID</th>
                  <th className="py-3 pr-4">Citizen</th>
                  <th className="py-3 pr-4">Service</th>
                  <th className="py-3 pr-4">Readiness</th>
                  <th className="py-3 pr-4">Current Status</th>
                  <th className="py-3 pr-4">Updated</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {data.applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="py-3.5 pr-4 font-mono font-semibold text-[#101C35] whitespace-nowrap">
                      {app.trackingId}
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="font-semibold text-[#101C35]">{app.citizenName}</div>
                      <div className="text-slate-500">{app.citizenDistrict}</div>
                    </td>
                    <td className="py-3.5 pr-4 max-w-xs">
                      <div className="font-medium text-[#101C35] truncate">{app.serviceName}</div>
                      <div className="text-slate-500">{app.serviceCategory}</div>
                    </td>
                    <td className="py-3.5 pr-4 font-mono font-semibold text-[#0D8A7C] tabular-nums">
                      {app.readinessCompleteness ?? 0}%
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-[#101C35]">
                      {formatStageLabel(app.currentStage)}
                    </td>
                    <td className="py-3.5 pr-4 font-mono text-slate-500 whitespace-nowrap">
                      {formatDateTime(app.lastUpdatedAt)}
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/officer/review/${app.id}`)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] cursor-pointer whitespace-nowrap"
                      >
                        Inspect &amp; Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function OfficerReviewPage({ applicationId }: { applicationId: string }) {
  const { token, navigate } = useAuth();
  const [detail, setDetail] = useState<{
    application: ApplicationRecord;
    citizenProfile: {
      passportCode: string;
      fullName: string;
      dateOfBirth: string;
      district: string;
      state: string;
      educationLevel: string;
      institutionName: string;
      academicPercentage: number;
      annualIncome: number;
      bankName: string;
      bankAccountLast4: string;
      bankIfsc: string;
    } | null;
    consentGranted: boolean;
    documents: CitizenDocument[];
    readiness: ReadinessReport | null;
    aiOfficerBrief: { summary: string; source: 'gemini' | 'demo_fallback' } | null;
    history: ApplicationStatusEvent[];
    remarks: OfficerRemark[];
  } | null>(null);

  const [remark, setRemark] = useState('');
  const [requiredAction, setRequiredAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadDetail = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiRequest<NonNullable<typeof detail>>(`/officer/applications/${applicationId}`, {
        token,
      });
      setDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load application review file.');
    } finally {
      setLoading(false);
    }
  }, [applicationId, token]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const submitDecision = async (
    action: 'start_review' | 'request_correction' | 'approve_demo' | 'reject_demo' | 'add_remark',
  ) => {
    if (!token) return;
    setError('');
    setFeedback('');
    if (!remark.trim()) {
      setError('Please enter officer remarks before recording an action.');
      return;
    }
    setBusy(true);
    try {
      await apiRequest(`/officer/applications/${applicationId}/action`, {
        method: 'POST',
        token,
        body: { action, remark: remark.trim(), requiredAction: requiredAction.trim() || undefined },
      });
      setRemark('');
      setRequiredAction('');
      setFeedback('Officer action recorded and citizen notified.');
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record officer action.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadDoc = async (doc: CitizenDocument) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/uploads/${doc.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Unable to preview document.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.fileName || `${doc.documentType}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open file.');
    }
  };

  if (loading || !detail) {
    return <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">Loading review dossier...</div>;
  }

  const { application, citizenProfile, consentGranted, documents, readiness, aiOfficerBrief, history, remarks } = detail;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/officer/dashboard')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#101C35] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Officer Queue</span>
        </button>
        <div className="font-mono text-xs font-bold text-[#0D8A7C]">{application.trackingId}</div>
      </div>

      {/* Application Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500">
            {application.serviceCategory} · Submitted {formatDateTime(application.submittedAt)}
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#101C35]">{application.serviceName}</h1>
          <div className="mt-1 text-sm text-slate-600">
            Applicant: <strong>{citizenProfile?.fullName || application.formData.applicantName}</strong> · Current Status:{' '}
            <strong className="text-[#0D8A7C]">{formatStageLabel(application.currentStage)}</strong>
          </div>
        </div>
        <div className="px-4 py-2.5 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs">
          <div className="text-slate-500">Readiness Score</div>
          <div className="font-mono text-xl font-bold text-[#101C35] tabular-nums">
            {readiness?.completenessPercentage ?? 0}%
          </div>
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-[#0D8A7C] font-medium">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* AI-Assisted Readiness Summary (Explicitly Human-Supervised) */}
      {aiOfficerBrief && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0D8A7C]">
              <ShieldCheck className="w-4 h-4" />
              <span>AI-Assisted Officer Readiness Brief (Advisory Only)</span>
            </div>
            <span className="text-[11px] text-slate-500">
              {aiOfficerBrief.source === 'gemini' ? 'Gemini AI' : 'Demo Fallback'} · Final decision belongs to Officer
            </span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">{aiOfficerBrief.summary}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Consented Profile + Documents + Readiness Checks */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-[#101C35]">Consented Citizen Passport Data</h2>
              <span className="text-xs font-semibold text-[#0D8A7C]">
                {consentGranted ? 'Consent Active' : 'No Consent'}
              </span>
            </div>

            {citizenProfile && (
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-500">Passport Code</span>
                  <div className="font-mono font-semibold text-[#101C35]">{citizenProfile.passportCode}</div>
                </div>
                <div>
                  <span className="text-slate-500">Date of Birth</span>
                  <div className="font-mono text-[#101C35]">{citizenProfile.dateOfBirth}</div>
                </div>
                <div>
                  <span className="text-slate-500">District &amp; State</span>
                  <div className="text-[#101C35]">
                    {citizenProfile.district}, {citizenProfile.state}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Education &amp; Score</span>
                  <div className="text-[#101C35]">
                    {citizenProfile.educationLevel} ({citizenProfile.academicPercentage}%)
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Annual Household Income</span>
                  <div className="font-mono text-[#101C35]">
                    ₹{citizenProfile.annualIncome.toLocaleString('en-IN')}
                  </div>
                </div>
                <div>
                  <span className="text-slate-500">Bank Reference</span>
                  <div className="font-mono text-[#101C35]">
                    {citizenProfile.bankName} · ****{citizenProfile.bankAccountLast4} ({citizenProfile.bankIfsc})
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
              Attached Document Checklist
            </h2>
            <div className="divide-y divide-slate-200">
              {documents.map((doc) => (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-bold text-[#101C35]">{doc.title}</div>
                      <div className="text-slate-500">
                        {doc.verificationSource} · Expires <span className="font-mono">{doc.expiryDate}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(doc)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
              Application History
            </h2>
            <div className="divide-y divide-slate-200">
              {history.map((h) => (
                <div key={h.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101C35]">{h.label}</span>
                    <span className="font-mono text-slate-500">{formatDateTime(h.timestamp)}</span>
                  </div>
                  <div className="text-slate-600 mt-0.5">{h.note}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Human Officer Decision Panel & Remarks */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#101C35]">
              Human Officer Decision Panel
            </h2>
            <p className="text-xs text-slate-600">
              Record remarks, request citizen corrections, or record a demo workflow decision. Every action is logged in the audit trail.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Officer Remarks</label>
              <textarea
                rows={3}
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="Enter verification notes or decision reasoning..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Required Citizen Action (Optional — for Correction Requests)
              </label>
              <input
                type="text"
                value={requiredAction}
                onChange={(e) => setRequiredAction(e.target.value)}
                placeholder="e.g., Re-upload clearer Income Certificate"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void submitDecision('start_review')}
                className="py-2.5 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer"
              >
                Mark In Review
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submitDecision('request_correction')}
                className="py-2.5 px-3 rounded-lg border border-amber-300 bg-amber-50 text-xs font-bold text-amber-900 hover:bg-amber-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Request Correction</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submitDecision('approve_demo')}
                className="py-2.5 px-3 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Record Demo Approval</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void submitDecision('reject_demo')}
                className="py-2.5 px-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Record Demo Rejection</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-base font-bold text-[#101C35] pb-2 border-b border-slate-200">
              Recorded Officer Remarks
            </h3>
            {remarks.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">No remarks added yet.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {remarks.map((r) => (
                  <div key={r.id} className="py-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101C35]">{r.officerName}</span>
                      <span className="font-mono text-slate-500">{formatDateTime(r.createdAt)}</span>
                    </div>
                    <p className="text-slate-700">{r.remark}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
