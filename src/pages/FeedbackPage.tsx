import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime } from '../lib/api';
import type { CitizenFeedbackRecord, GovernmentService } from '../types';

export function FeedbackPage() {
  const { user, token, navigate } = useAuth();
  const [services, setServices] = useState<GovernmentService[]>([]);
  const [feedbackList, setFeedbackList] = useState<CitizenFeedbackRecord[]>([]);
  const [communityAvg, setCommunityAvg] = useState<{ totalCount: number; averageRating: number } | null>(null);

  const [serviceId, setServiceId] = useState('');
  const [feedbackType, setFeedbackType] = useState<'rating' | 'suggestion' | 'issue_report'>('rating');
  const [rating, setRating] = useState(5);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [srvRes, fbRes] = await Promise.all([
        apiRequest<{ services: GovernmentService[] }>('/services'),
        apiRequest<{
          feedback: CitizenFeedbackRecord[];
          communitySummary?: { totalCount: number; averageRating: number };
        }>('/feedback', { token }),
      ]);
      setServices(srvRes.services);
      setFeedbackList(fbRes.feedback);
      setCommunityAvg(fbRes.communitySummary || null);
    } catch {
      // ignore initial error
    }
  }, [token]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      navigate('/citizen/login');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest<{ feedback: CitizenFeedbackRecord }>('/feedback', {
        method: 'POST',
        token,
        body: {
          serviceId: serviceId || undefined,
          feedbackType,
          rating,
          subject,
          message,
        },
      });
      setFeedbackList((prev) => [res.feedback, ...prev]);
      setSubject('');
      setMessage('');
      setSuccess('Thank you! Your feedback has been recorded in CiviNexa AI.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkReviewed = async (id: string) => {
    if (!token) return;
    try {
      const res = await apiRequest<{ feedback: CitizenFeedbackRecord }>(`/feedback/${id}/review`, {
        method: 'PATCH',
        token,
      });
      setFeedbackList((prev) => prev.map((f) => (f.id === id ? res.feedback : f)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to mark feedback as reviewed.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <MessageSquarePlus className="w-4 h-4" />
            <span>Citizen Feedback · Ratings, Suggestions &amp; Issue Reports</span>
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            Share Service Feedback
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Rate sample services, propose accessibility or workflow improvements, and report issues directly to administrators.
          </p>
        </div>

        {communityAvg && (
          <div className="px-5 py-3 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs shrink-0">
            <div className="text-slate-500">Community Rating (Demo DB)</div>
            <div className="mt-0.5 font-mono text-xl font-bold text-[#101C35] tabular-nums">
              {communityAvg.averageRating} / 5.0 · {communityAvg.totalCount} entries
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4 h-fit"
        >
          <h2 className="font-display text-lg font-bold text-[#101C35]">Submit Feedback or Issue Report</h2>

          {!user && (
            <div className="p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs text-slate-600">
              Sign in to submit feedback and track officer review status.{' '}
              <button
                type="button"
                onClick={() => navigate('/citizen/login')}
                className="font-bold text-[#0D8A7C] hover:underline cursor-pointer"
              >
                Citizen Sign In
              </button>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-[#0D8A7C] font-medium">
              {success}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Feedback Category</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'rating' as const, label: 'Service Rating' },
                { id: 'suggestion' as const, label: 'Suggestion' },
                { id: 'issue_report' as const, label: 'Issue Report' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeedbackType(t.id)}
                  className={`py-2 px-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    feedbackType === t.id
                      ? 'bg-[#101C35] text-white border-[#101C35]'
                      : 'bg-white text-[#101C35] border-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Related Service (Optional)</label>
            <select
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              <option value="">General CiviNexa AI Platform</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 mb-1">Service Rating (1 to 5 Stars)</div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={`Rate ${star} stars`}
                  onClick={() => setRating(star)}
                  className={`p-2 rounded-lg border cursor-pointer ${
                    star <= rating
                      ? 'bg-amber-50 border-amber-300 text-amber-600'
                      : 'bg-white border-slate-200 text-slate-400'
                  }`}
                >
                  <Star className="w-4 h-4 fill-current" />
                </button>
              ))}
              <span className="ml-2 font-mono text-xs font-bold text-[#101C35]">{rating} / 5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Clearer readiness error guidance"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Details / Suggestions</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your experience, suggestion, or issue..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#101C35] pb-3 border-b border-slate-200">
            Feedback History ({feedbackList.length})
          </h2>

          {feedbackList.length === 0 ? (
            <p className="py-8 text-xs text-slate-500 text-center">No feedback records yet.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {feedbackList.map((fb) => (
                <div key={fb.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-x-2 text-slate-500">
                      <span className="font-bold text-[#101C35]">{fb.userName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{fb.feedbackType.replace('_', ' ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-bold text-amber-700">{fb.rating}/5 ★</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatDateTime(fb.createdAt)}</span>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        fb.status === 'reviewed' ? 'text-[#0D8A7C]' : 'text-slate-600'
                      }`}
                    >
                      {fb.status === 'reviewed' ? 'Reviewed' : 'Received'}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-[#101C35]">{fb.subject}</div>
                  {fb.serviceName && (
                    <div className="text-xs text-[#0D8A7C] font-medium">{fb.serviceName}</div>
                  )}
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{fb.message}</p>

                  {(user?.role === 'officer' || user?.role === 'admin') && fb.status !== 'reviewed' && (
                    <button
                      type="button"
                      onClick={() => void handleMarkReviewed(fb.id)}
                      className="mt-1 px-3 py-1 rounded border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0D8A7C]" />
                      <span>Mark Reviewed</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
