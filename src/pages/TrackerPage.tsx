import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Search, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime, formatStageLabel } from '../lib/api';
import type { ApplicationRecord, ApplicationStatusEvent, OfficerRemark } from '../types';

const TIMELINE_STAGES = [
  { key: 'application_created', label: '1. Application Created' },
  { key: 'documents_checked', label: '2. Documents Checked' },
  { key: 'readiness_assessment', label: '3. Readiness Assessment' },
  { key: 'submitted', label: '4. Submitted Successfully' },
  { key: 'officer_review', label: '5. Officer Review' },
  { key: 'correction_required', label: '6. Correction Required (If Applicable)' },
  { key: 'final_decision', label: '7. Final Decision Recorded' },
];

export function TrackerPage({ initialApplicationId }: { initialApplicationId?: string }) {
  const { token, user, navigate } = useAuth();
  const [searchId, setSearchId] = useState(initialApplicationId || 'CNX-2026-1042');
  const [myApps, setMyApps] = useState<ApplicationRecord[]>([]);
  const [tracked, setTracked] = useState<{
    application: ApplicationRecord;
    history: ApplicationStatusEvent[];
    remarks: OfficerRemark[];
    readinessSummary?: { completenessPercentage: number; isReady: boolean; headline: string } | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTracking = useCallback(
    async (idOrCode: string) => {
      const clean = idOrCode.trim();
      if (!clean) return;
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<{
          application: ApplicationRecord;
          history: ApplicationStatusEvent[];
          remarks: OfficerRemark[];
          readinessSummary?: { completenessPercentage: number; isReady: boolean; headline: string } | null;
        }>(`/applications/track/${encodeURIComponent(clean)}`, { token });
        setTracked(res);
      } catch (err) {
        setTracked(null);
        setError(err instanceof Error ? err.message : 'Application ID not found.');
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    if (token && user?.role === 'citizen') {
      apiRequest<{ applications: ApplicationRecord[] }>('/applications', { token })
        .then((res) => {
          setMyApps(res.applications);
          if (!initialApplicationId && res.applications.length > 0) {
            setSearchId(res.applications[0].trackingId);
            void fetchTracking(res.applications[0].trackingId);
            return;
          }
        })
        .catch(() => null);
    }
    if (initialApplicationId) {
      void fetchTracking(initialApplicationId);
    } else {
      void fetchTracking('CNX-2026-1042');
    }
  }, [initialApplicationId, token, user, fetchTracking]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchTracking(searchId);
  };

  const getStageRank = (stage: string) => {
    if (stage === 'application_created') return 0;
    if (stage === 'documents_checked') return 1;
    if (stage === 'readiness_assessment') return 2;
    if (stage === 'submitted') return 3;
    if (stage === 'officer_review') return 4;
    if (stage === 'correction_required') return 5;
    if (stage === 'final_decision_approved' || stage === 'final_decision_rejected') return 6;
    return 0;
  };

  const currentRank = tracked ? getStageRank(tracked.application.currentStage) : -1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <div className="text-xs font-semibold text-[#0D8A7C]">
            Module 4 · Transparent Milestone Visibility
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Smart Application Journey Tracker
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Enter a unique tracking ID (for example, <span className="font-mono font-semibold">CNX-2026-1042</span>) to view real-time progress, officer remarks, and required actions. No approval dates are promised.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter Tracking ID (e.g., CNX-2026-1042)"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm font-mono bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] cursor-pointer shrink-0"
          >
            {loading ? 'Searching...' : 'Track Application'}
          </button>
        </form>

        {myApps.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Your applications:</span>
            {myApps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => {
                  setSearchId(app.trackingId);
                  void fetchTracking(app.trackingId);
                }}
                className="px-3 py-1 rounded-lg bg-[#F4F7FA] border border-slate-200 font-mono text-[#101C35] hover:border-[#12B8A6] cursor-pointer"
              >
                {app.trackingId}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {tracked && (
        <div className="space-y-6">
          {/* Status Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <div className="font-mono text-sm font-bold text-[#0D8A7C]">{tracked.application.trackingId}</div>
                <h2 className="mt-1 font-display text-xl font-bold text-[#101C35]">
                  {tracked.application.serviceName}
                </h2>
                <div className="mt-1 text-xs text-slate-500 flex flex-wrap gap-x-3">
                  <span>Submitted: {formatDateTime(tracked.application.submittedAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Assigned Officer: {tracked.application.assignedOfficerName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Updated: {formatDateTime(tracked.application.lastUpdatedAt)}</span>
                </div>
              </div>
              <div className="px-4 py-2 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs font-bold text-[#101C35] shrink-0">
                {formatStageLabel(tracked.application.currentStage)}
              </div>
            </div>

            {tracked.application.requiredCitizenAction && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-amber-900">Required Citizen Action</div>
                    <div className="text-sm text-amber-800">{tracked.application.requiredCitizenAction}</div>
                  </div>
                </div>
                {user?.role === 'citizen' && (
                  <button
                    type="button"
                    onClick={() => navigate(`/applications/${tracked.application.id}/readiness`)}
                    className="px-4 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <span>Fix &amp; Resubmit</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* 7-Stage Visual Progress Timeline */}
            <div className="pt-2">
              <div className="text-xs font-semibold text-slate-500 mb-4">7-Stage Progress Timeline</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {TIMELINE_STAGES.map((stage, idx) => {
                  const isCorrectionStage = stage.key === 'correction_required';
                  const hasCorrection =
                    tracked.application.currentStage === 'correction_required' ||
                    tracked.history.some((h) => h.stage === 'correction_required');
                  const completed =
                    (idx < currentRank && !(isCorrectionStage && !hasCorrection)) ||
                    (idx === currentRank && idx !== 5);
                  const isActive = idx === currentRank;
                  const skippedCorrection = isCorrectionStage && !hasCorrection && currentRank > 4;

                  return (
                    <div
                      key={stage.key}
                      className={`p-3 rounded-xl border text-xs ${
                        isActive && isCorrectionStage
                          ? 'border-amber-400 bg-amber-50 text-amber-900'
                          : isActive
                            ? 'border-[#12B8A6] bg-teal-50/70 text-[#101C35]'
                            : completed
                              ? 'border-slate-200 bg-[#F4F7FA] text-[#101C35]'
                              : 'border-slate-200 bg-white text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        {completed || (isActive && idx === 6) ? (
                          <CheckCircle2 className="w-4 h-4 text-[#0D8A7C]" />
                        ) : isActive ? (
                          <Clock className="w-4 h-4 text-amber-600" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-slate-300 inline-block" />
                        )}
                      </div>
                      <div className="font-semibold leading-snug">
                        {skippedCorrection ? '6. No Correction Needed' : stage.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Officer Remarks & Application History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
                Officer Remarks
              </h3>
              {tracked.remarks.length === 0 ? (
                <p className="py-6 text-xs text-slate-500">No officer remarks recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-200 mt-2">
                  {tracked.remarks.map((r) => (
                    <div key={r.id} className="py-3.5 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#101C35]">{r.officerName}</span>
                        <span className="font-mono text-slate-500">{formatDateTime(r.createdAt)}</span>
                      </div>
                      <p className="text-sm text-slate-700">{r.remark}</p>
                      {r.requiredAction && (
                        <p className="text-xs text-amber-700 font-medium">Action: {r.requiredAction}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <h3 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
                Application History
              </h3>
              <div className="divide-y divide-slate-200 mt-2">
                {tracked.history.map((h) => (
                  <div key={h.id} className="py-3 space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#101C35]">{h.label}</span>
                      <span className="font-mono text-slate-500">{formatDateTime(h.timestamp)}</span>
                    </div>
                    <p className="text-xs text-slate-600">{h.note}</p>
                    <div className="text-[11px] text-slate-400">Actor: {h.actorName}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
