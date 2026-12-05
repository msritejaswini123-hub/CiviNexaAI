import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  Search,
  Send,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { apiRequest, formatDateTime } from '../lib/api';
import type { GrievanceRecord, GrievanceStatus } from '../types';

const DEPARTMENTS = [
  'Directorate of Higher Education & Student Welfare (Sample)',
  'District Revenue & Civic Certificates Unit (Sample)',
  'Urban Student Mobility Authority (Sample)',
  'Department of Labour & Employment Guidance (Sample)',
  'Social Welfare & Citizen Support Cell (Sample)',
  'Citizen Redressal & Desk Coordination Cell (Sample)',
];

const STATUS_DISPLAY: Record<GrievanceStatus, string> = {
  submitted: 'Submitted',
  categorized_routed: 'AI Categorized & Routed',
  in_review: 'In Officer Review',
  resolved_demo: 'Resolved (Demo)',
  closed_demo: 'Closed (Demo)',
};

export function GrievanceRedressalPage() {
  const { user, token, navigate, demoSignIn } = useAuth();
  const { language: appLanguage, speakText, supportsTts, supportsSpeechInput } = useAccessibility();

  const [grievances, setGrievances] = useState<GrievanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Form state
  const [complaintLang, setComplaintLang] = useState<'en' | 'te'>(appLanguage);
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [relatedAppId, setRelatedAppId] = useState('');
  const [listening, setListening] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  // Tracking lookup
  const [trackCode, setTrackCode] = useState('GRV-2026-4102');
  const [trackedGrievance, setTrackedGrievance] = useState<GrievanceRecord | null>(null);
  const [trackError, setTrackError] = useState('');

  // Officer triage editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<GrievanceStatus>('in_review');
  const [nextDept, setNextDept] = useState('');
  const [resolutionNote, setResolutionNote] = useState('');

  const loadGrievances = useCallback(async () => {
    if (!token) {
      setGrievances([]);
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ grievances: GrievanceRecord[] }>('/grievances', { token });
      setGrievances(res.grievances);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load grievances.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadGrievances();
  }, [loadGrievances]);

  const handleTrackLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trackCode.trim()) return;
    setTrackError('');
    try {
      const res = await apiRequest<{ grievance: GrievanceRecord }>(
        `/grievances/track/${encodeURIComponent(trackCode.trim())}`,
        { token },
      );
      setTrackedGrievance(res.grievance);
    } catch (err) {
      setTrackedGrievance(null);
      setTrackError(err instanceof Error ? err.message : 'Grievance not found.');
    }
  };

  useEffect(() => {
    void handleTrackLookup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleDictation = () => {
    if (!supportsSpeechInput) return;
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = complaintLang === 'te' ? 'te-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setDescription((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSubmitGrievance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('/citizen/login');
      return;
    }
    setSubmitting(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ grievance: GrievanceRecord; citizenAck: string }>('/grievances', {
        method: 'POST',
        token,
        body: {
          subject,
          description,
          language: complaintLang,
          relatedApplicationTrackingId: relatedAppId || undefined,
        },
      });
      setGrievances((prev) => [res.grievance, ...prev]);
      setTrackedGrievance(res.grievance);
      setTrackCode(res.grievance.trackingId);
      setSubject('');
      setDescription('');
      setRelatedAppId('');
      setNotice(`${res.grievance.trackingId}: ${res.citizenAck}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to file grievance.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfficerUpdate = async (grievanceId: string) => {
    if (!token) return;
    setError('');
    try {
      const res = await apiRequest<{ grievance: GrievanceRecord }>(`/grievances/${grievanceId}/status`, {
        method: 'PATCH',
        token,
        body: {
          status: nextStatus,
          routedDepartment: nextDept || undefined,
          resolutionNote: resolutionNote || undefined,
        },
      });
      setGrievances((prev) => prev.map((g) => (g.id === grievanceId ? res.grievance : g)));
      if (trackedGrievance?.id === grievanceId) setTrackedGrievance(res.grievance);
      setEditingId(null);
      setResolutionNote('');
      setNotice(`Updated grievance ${res.grievance.trackingId} to ${STATUS_DISPLAY[res.grievance.status]}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update grievance.');
    }
  };

  const isStaff = user?.role === 'officer' || user?.role === 'admin';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <ShieldAlert className="w-4 h-4" />
            <span>AI Grievance Redressal · Multilingual Submission, Summarization &amp; Routing</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Citizen Grievance Redressal &amp; Triage
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-2xl">
            Submit complaints in English or Telugu (తెలుగు). AI generates a structured officer summary and suggests department routing while human officers manage final resolution.
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={() => void demoSignIn('ravi')}
            className="px-4 py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer whitespace-nowrap shrink-0"
          >
            Sign In as Ravi (Demo)
          </button>
        )}
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-[#0D8A7C] font-medium">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Multilingual Submission Form */}
        <form
          onSubmit={handleSubmitGrievance}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <h2 className="font-display text-lg font-bold text-[#101C35]">File a Complaint</h2>
            <div className="flex items-center gap-1 p-1 bg-[#F4F7FA] rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setComplaintLang('en')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  complaintLang === 'en' ? 'bg-white text-[#101C35] shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setComplaintLang('te')}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  complaintLang === 'te' ? 'bg-white text-[#101C35] shadow-sm' : 'text-slate-600'
                }`}
              >
                తెలుగు
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="grv-subject" className="block text-xs font-semibold text-slate-700 mb-1">
              {complaintLang === 'te' ? 'ఫిర్యాదు విషయం (Subject)' : 'Grievance Subject'}
            </label>
            <input
              id="grv-subject"
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={
                complaintLang === 'te'
                  ? 'ఉదా: ఉపకార వేతన ఆదాయ ధృవీకరణ ఆలస్యం'
                  : 'e.g., Delay in verification of Income Certificate'
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="grv-desc" className="block text-xs font-semibold text-slate-700">
                {complaintLang === 'te' ? 'వివరణ (Description)' : 'Complaint Details'}
              </label>
              {supportsSpeechInput && (
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                    listening ? 'text-red-600' : 'text-[#0D8A7C]'
                  }`}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{listening ? 'Stop Voice' : 'Dictate'}</span>
                </button>
              )}
            </div>
            <textarea
              id="grv-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                complaintLang === 'te'
                  ? 'దయచేసి మీ సమస్యను తెలుగులో లేదా ఆంగ్లంలో వివరంగా వ్రాయండి...'
                  : 'Describe what happened, relevant dates, and which service or office is involved...'
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label htmlFor="grv-app-ref" className="block text-xs font-semibold text-slate-700 mb-1">
              Related Application Tracking ID (Optional)
            </label>
            <input
              id="grv-app-ref"
              type="text"
              value={relatedAppId}
              onChange={(e) => setRelatedAppId(e.target.value)}
              placeholder="e.g., CNX-2026-1019"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Categorizing & Routing...' : 'Submit Grievance for AI Routing'}</span>
          </button>

          <p className="text-[11px] text-slate-500">
            Note: AI categorization &amp; routing assist administrative triage; human officers review and resolve every grievance.
          </p>
        </form>

        {/* Right Column: Grievance Tracker & List */}
        <div className="lg:col-span-7 space-y-6">
          {/* Grievance ID Lookup */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#101C35]">Track Grievance by ID</h2>
            <form onSubmit={handleTrackLookup} className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="Enter GRV-2026-4102 or GRV-2026-3890"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer whitespace-nowrap"
              >
                Lookup Grievance
              </button>
            </form>

            {trackError && <div className="text-xs text-red-700">{trackError}</div>}

            {trackedGrievance && (
              <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#101C35]">{trackedGrievance.trackingId}</span>
                  <span className="font-semibold text-[#0D8A7C]">
                    {STATUS_DISPLAY[trackedGrievance.status]} · {trackedGrievance.priority}
                  </span>
                </div>
                <div className="text-sm font-bold text-[#101C35]">{trackedGrievance.subject}</div>
                <div className="text-xs text-slate-600">
                  Category: <strong>{trackedGrievance.aiCategory}</strong> · Routed Department:{' '}
                  <strong>{trackedGrievance.routedDepartment}</strong>
                </div>
                {trackedGrievance.aiSummary && (
                  <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#101C35]">AI Grievance Summary</span>
                      {supportsTts && (
                        <button
                          type="button"
                          onClick={() => speakText(trackedGrievance.aiSummary, 'en')}
                          className="inline-flex items-center gap-1 text-[#0D8A7C] font-semibold cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Listen</span>
                        </button>
                      )}
                    </div>
                    <p>{trackedGrievance.aiSummary}</p>
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-slate-200">
                  {trackedGrievance.timeline.map((ev) => (
                    <div key={ev.id} className="flex items-start gap-2 text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0D8A7C] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#101C35]">{ev.label}</span> ·{' '}
                        <span className="font-mono text-slate-500">{formatDateTime(ev.timestamp)}</span>
                        <div className="text-slate-600">{ev.note}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Authenticated Citizen or Officer Grievance Queue */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
              {isStaff ? `All Citizen Grievances (${grievances.length})` : `My Submitted Grievances (${grievances.length})`}
            </h2>

            {!user ? (
              <p className="text-xs text-slate-500 py-4">
                Sign in as a citizen or officer to view full grievance records, AI triage summaries, and officer status updates.
              </p>
            ) : loading ? (
              <p className="text-xs text-slate-500 py-4">Loading grievances...</p>
            ) : grievances.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No grievances submitted under this account yet.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {grievances.map((grv) => (
                  <div key={grv.id} className="py-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-2 text-slate-500">
                        <span className="font-mono font-bold text-[#101C35]">{grv.trackingId}</span>
                        <span aria-hidden="true">·</span>
                        <span>{grv.aiCategory}</span>
                        <span aria-hidden="true">·</span>
                        <span>{grv.language === 'te' ? 'తెలుగు' : 'English'}</span>
                      </div>
                      <span className="font-semibold text-[#0D8A7C] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{STATUS_DISPLAY[grv.status]}</span>
                      </span>
                    </div>

                    <div className="text-sm font-bold text-[#101C35]">{grv.subject}</div>
                    <p className="text-xs text-slate-600 leading-relaxed">{grv.aiSummary}</p>
                    <div className="text-xs text-slate-500">
                      Department: <strong className="text-[#101C35]">{grv.routedDepartment}</strong>
                      {grv.officerResolutionNote && ` · Officer Note: ${grv.officerResolutionNote}`}
                    </div>

                    {isStaff && (
                      <div className="pt-2">
                        {editingId === grv.id ? (
                          <div className="p-3.5 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <select
                                value={nextStatus}
                                onChange={(e) => setNextStatus(e.target.value as GrievanceStatus)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                              >
                                <option value="categorized_routed">Categorized &amp; Routed</option>
                                <option value="in_review">In Officer Review</option>
                                <option value="resolved_demo">Resolved (Demo)</option>
                                <option value="closed_demo">Closed (Demo)</option>
                              </select>
                              <select
                                value={nextDept || grv.routedDepartment}
                                onChange={(e) => setNextDept(e.target.value)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                              >
                                {DEPARTMENTS.map((d) => (
                                  <option key={d} value={d}>
                                    {d}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <input
                              type="text"
                              value={resolutionNote}
                              onChange={(e) => setResolutionNote(e.target.value)}
                              placeholder="Enter officer triage or resolution remark..."
                              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                            />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => void handleOfficerUpdate(grv.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold cursor-pointer"
                              >
                                Save Status Update
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(grv.id);
                              setNextStatus(grv.status);
                              setNextDept(grv.routedDepartment);
                            }}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer"
                          >
                            Update Routing / Status
                          </button>
                        )}
                      </div>
                    )}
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
