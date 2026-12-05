import { useEffect, useState } from 'react';
import { BarChart3, Database } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime } from '../lib/api';
import type { GovernmentAnalyticsData } from '../types';

export function GovernmentAnalyticsPage() {
  const { token, user, navigate } = useAuth();
  const [analytics, setAnalytics] = useState<GovernmentAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    apiRequest<GovernmentAnalyticsData>('/analytics/government', { token })
      .then(setAnalytics)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load government analytics.'))
      .finally(() => setLoading(false));
  }, [token]);

  if (!user || (user.role !== 'officer' && user.role !== 'admin')) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-red-700">
        Officer or Administrator access is required to inspect consolidated government analytics.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="p-6 bg-white border border-red-200 rounded-2xl text-sm text-red-700">
        {error || 'No analytics records available.'}
      </div>
    );
  }

  const maxStatus = Math.max(1, ...analytics.statusBreakdown.map((s) => s.count));
  const maxMissing = Math.max(1, ...analytics.frequentlyMissingDocuments.map((m) => m.count));
  const maxDemand = Math.max(1, ...analytics.serviceDemandTrends.map((d) => d.applicationCount));

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <BarChart3 className="w-4 h-4" />
            <span>Live Prototype Database Aggregations</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Government Administration Analytics
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-[#0D8A7C] shrink-0" />
            <span>{analytics.dataSourceNote}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/officer/dashboard')}
          className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
        >
          Back to Officer Queue
        </button>
      </div>

      {/* Pending Application Statistics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Total Records', value: analytics.pendingStats.totalApplications },
          { label: 'Draft / Readiness', value: analytics.pendingStats.draftOrReadiness },
          { label: 'Awaiting Review', value: analytics.pendingStats.awaitingOfficerReview },
          { label: 'In Officer Review', value: analytics.pendingStats.activelyInReview },
          { label: 'Needs Correction', value: analytics.pendingStats.awaitingCitizenCorrection },
          { label: 'Avg Readiness', value: `${analytics.pendingStats.averageReadinessPercent}%` },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{stat.label}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#101C35] tabular-nums">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Application Status & Frequently Missing Documents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#101C35]">
            Application Status Distribution (Real DB Rows)
          </h2>
          <div className="space-y-3">
            {analytics.statusBreakdown.map((item) => (
              <div key={item.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-mono font-bold text-[#101C35] tabular-nums">{item.count}</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#101C35] rounded-full"
                    style={{ width: `${Math.round((item.count / maxStatus) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#101C35]">
            Frequently Missing or Expired Documents
          </h2>
          {analytics.frequentlyMissingDocuments.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">No missing document incidents recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {analytics.frequentlyMissingDocuments.map((doc) => (
                <div key={doc.documentLabel} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-3">
                    <span className="font-medium text-slate-700 truncate">{doc.documentLabel}</span>
                    <span className="font-mono font-bold text-amber-700 tabular-nums shrink-0">{doc.count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#E6B85C] rounded-full"
                      style={{ width: `${Math.round((doc.count / maxMissing) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Service Demand Trends & Monthly Application Summary Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#101C35]">Service Demand Trends</h2>
          <div className="space-y-3">
            {analytics.serviceDemandTrends.map((srv) => (
              <div key={srv.serviceId} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-medium text-[#101C35] truncate">{srv.serviceName}</span>
                  <span className="font-mono text-slate-600 tabular-nums shrink-0">
                    {srv.applicationCount} total · {srv.submittedCount} submitted
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#12B8A6] rounded-full"
                    style={{ width: `${Math.round((srv.applicationCount / maxDemand) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#101C35]">Monthly Application Summaries</h2>
            <span className="text-xs text-slate-500">
              Citizen Feedback Avg: <strong className="font-mono text-[#0D8A7C]">{analytics.feedbackSummary.averageRating}/5</strong> ({analytics.feedbackSummary.totalResponses} reviews)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Month</th>
                  <th className="py-2 pr-3 text-right">Created</th>
                  <th className="py-2 pr-3 text-right">Submitted</th>
                  <th className="py-2 pr-3 text-right">Corrections</th>
                  <th className="py-2 text-right">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                {analytics.monthlySummaries.map((m) => (
                  <tr key={m.month}>
                    <td className="py-2.5 pr-3 font-semibold text-[#101C35]">{m.month}</td>
                    <td className="py-2.5 pr-3 text-right">{m.created}</td>
                    <td className="py-2.5 pr-3 text-right">{m.submitted}</td>
                    <td className="py-2.5 pr-3 text-right text-amber-700">{m.corrections}</td>
                    <td className="py-2.5 text-right text-[#0D8A7C]">{m.completed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
            Last computed: {formatDateTime(analytics.generatedAt)}
          </div>
        </div>
      </div>
    </div>
  );
}
