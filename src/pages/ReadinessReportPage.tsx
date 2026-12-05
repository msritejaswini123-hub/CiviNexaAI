import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Send,
  Upload,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { ApplicationRecord, ReadinessReport } from '../types';

export function ReadinessReportPage({ applicationId }: { applicationId: string }) {
  const { token, navigate } = useAuth();
  const [application, setApplication] = useState<ApplicationRecord | null>(null);
  const [readiness, setReadiness] = useState<ReadinessReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Quick correction upload state (for seamless missing document resolution)
  const [uploadDocType, setUploadDocType] = useState('income_certificate');
  const [uploadTitle, setUploadTitle] = useState('Official Household Income Certificate (Sample)');
  const [uploadExpiry, setUploadExpiry] = useState('2027-09-30');
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const loadApplication = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiRequest<{
        application: ApplicationRecord;
        readiness: ReadinessReport | null;
      }>(`/applications/${applicationId}`, { token });
      setApplication(res.application);
      setReadiness(res.readiness);

      const firstMissingDoc = res.readiness?.correctionChecklist.find((c) => c.actionType === 'upload_document');
      if (firstMissingDoc) {
        setUploadDocType(firstMissingDoc.targetFieldOrDoc);
        setUploadTitle(firstMissingDoc.title.replace(/^Upload\s+|^Renew expired\s+/i, '') + ' (Sample)');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load readiness report.');
    } finally {
      setLoading(false);
    }
  }, [applicationId, token]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const handleRerunReadiness = async () => {
    if (!token) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ application: ApplicationRecord; readiness: ReadinessReport }>(
        `/applications/${applicationId}/readiness`,
        { method: 'POST', token },
      );
      setApplication(res.application);
      setReadiness(res.readiness);
      setNotice(
        res.readiness.isReady
          ? 'Readiness Engine verified 100% completeness. You can submit your application now.'
          : `Readiness re-checked (${res.readiness.completenessPercentage}%). Complete the remaining checklist items below.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not re-run readiness check.');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickUploadCorrection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('documentType', uploadDocType);
      formData.append('title', uploadTitle);
      formData.append('documentNumberMasked', 'INC-2026-WGL-4410');
      formData.append('issuedDate', '2026-10-01');
      formData.append('expiryDate', uploadExpiry);
      if (uploadFile) {
        formData.append('file', uploadFile);
      }

      await apiRequest('/passport/documents', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });

      const rerun = await apiRequest<{ application: ApplicationRecord; readiness: ReadinessReport }>(
        `/applications/${applicationId}/readiness`,
        { method: 'POST', token },
      );
      setApplication(rerun.application);
      setReadiness(rerun.readiness);
      setUploadFile(null);
      setNotice('Document uploaded to Citizen Passport and Readiness Report updated!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload correction document.');
    } finally {
      setBusy(false);
    }
  };

  const handleGrantConsentFix = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await apiRequest<{ application: ApplicationRecord; readiness: ReadinessReport }>(
        `/applications/${applicationId}`,
        {
          method: 'PUT',
          token,
          body: { grantConsent: true },
        },
      );
      setApplication(res.application);
      setReadiness(res.readiness);
      setNotice('Consent authorized and Readiness Report refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update consent.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitApplication = async () => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/applications/${applicationId}/submit`, { method: 'POST', token });
      navigate(`/applications/${applicationId}/tracker`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission blocked by Readiness Engine.');
    } finally {
      setBusy(false);
    }
  };

  if (loading || !application || !readiness) {
    return <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">Generating Readiness Report...</div>;
  }

  const isAlreadySubmitted = ['submitted', 'officer_review', 'final_decision_approved', 'final_decision_rejected'].includes(
    application.currentStage,
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Main Verdict Banner */}
      <div
        className={`rounded-2xl border p-6 sm:p-8 bg-white ${
          readiness.isReady ? 'border-teal-300' : 'border-amber-300'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-mono font-semibold text-slate-500">
              Module 2 · Deterministic Readiness Engine · {application.trackingId}
            </div>
            <div className="flex items-center gap-3">
              {readiness.isReady ? (
                <CheckCircle2 className="w-7 h-7 text-[#0D8A7C] shrink-0" />
              ) : (
                <AlertTriangle className="w-7 h-7 text-amber-600 shrink-0" />
              )}
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
                {readiness.headline}
              </h1>
            </div>
            <p className="text-sm text-slate-600">
              Service: <strong>{application.serviceName}</strong> · Evaluated against sample eligibility rules and mandatory document checks.
            </p>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <div className="text-right">
              <div className="text-xs text-slate-500">Completeness</div>
              <div
                className={`font-mono text-3xl font-bold tabular-nums ${
                  readiness.isReady ? 'text-[#0D8A7C]' : 'text-amber-700'
                }`}
              >
                {readiness.completenessPercentage}%
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleRerunReadiness}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#101C35] hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
              <span>Re-run Check</span>
            </button>
          </div>
        </div>

        <div className="mt-6 h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
          <div
            className={`h-full transition-all ${readiness.isReady ? 'bg-[#12B8A6]' : 'bg-[#E6B85C]'}`}
            style={{ width: `${readiness.completenessPercentage}%` }}
          />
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

      {/* Step-by-Step Correction Checklist + Quick Fix */}
      {!readiness.isReady && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#101C35]">
              Step-by-Step Correction Checklist
            </h2>
            <p className="text-xs text-slate-500">
              Resolve these items before submitting so your application reaches the reviewing officer cleanly.
            </p>

            <div className="space-y-3">
              {readiness.correctionChecklist.map((item) => (
                <div key={item.stepNumber} className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-amber-700">
                      Correction {item.stepNumber}
                    </span>
                    {item.actionType === 'update_passport' && (
                      <button
                        type="button"
                        onClick={() => navigate('/citizen/passport')}
                        className="text-xs font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
                      >
                        Fix in Citizen Passport →
                      </button>
                    )}
                    {item.actionType === 'grant_consent' && (
                      <button
                        type="button"
                        onClick={handleGrantConsentFix}
                        className="text-xs font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
                      >
                        Grant Consent Now →
                      </button>
                    )}
                  </div>
                  <div className="text-sm font-bold text-[#101C35]">{item.title}</div>
                  <div className="text-xs text-slate-600">
                    <strong>Why required:</strong> {item.reason}
                  </div>
                  <div className="text-xs text-[#0D8A7C] font-medium">
                    <strong>Suggested next step:</strong> {item.suggestedStep}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Inline Missing Document Resolver */}
          <form
            onSubmit={handleQuickUploadCorrection}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#101C35]">
                Quick-Fix Missing Document
              </h2>
              <p className="text-xs text-slate-500">
                Upload the missing document directly to your Citizen Passport and re-run readiness automatically.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Document Type</label>
              <select
                value={uploadDocType}
                onChange={(e) => setUploadDocType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="income_certificate">Household Income Certificate</option>
                <option value="educational_certificate">Educational Certificate</option>
                <option value="identity_card">Citizen Identity Card</option>
                <option value="bank_passbook">Bank Account Passbook</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
              <input
                type="text"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Until (Expiry Date)</label>
              <input
                type="date"
                required
                value={uploadExpiry}
                onChange={(e) => setUploadExpiry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Attach File (Optional PDF, JPG, PNG, TXT)
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.txt"
                onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-[#101C35]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{busy ? 'Uploading & Re-checking...' : 'Upload to Passport & Re-check'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Detailed Deterministic Checks Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="pb-4 border-b border-slate-200">
          <h2 className="font-display text-lg font-bold text-[#101C35]">
            Deterministic Rules Inspection Log
          </h2>
          <p className="text-xs text-slate-500">
            Every check below is evaluated deterministically against the sample service rules.
          </p>
        </div>

        <div className="divide-y divide-slate-200 mt-2">
          {readiness.checks.map((chk) => {
            const passed = chk.status === 'passed';
            return (
              <div key={chk.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[#101C35]">{chk.label}</div>
                  <div className="text-xs text-slate-600">{chk.reason}</div>
                  {chk.nextStep && !passed && (
                    <div className="text-xs text-amber-700 font-medium">Next step: {chk.nextStep}</div>
                  )}
                </div>
                <div className="shrink-0">
                  {passed ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D8A7C]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Passed</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                      <XCircle className="w-4 h-4" />
                      <span className="capitalize">{chk.status}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submission Footer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="text-xs text-slate-600">
          {isAlreadySubmitted
            ? `This application (${application.trackingId}) has already been submitted.`
            : readiness.isReady
              ? `Ready to submit as ${application.trackingId}. Final review is performed by human officers.`
              : 'Resolve all checklist items above to unlock final submission.'}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/citizen/dashboard')}
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer"
          >
            Back to Dashboard
          </button>

          {isAlreadySubmitted ? (
            <button
              type="button"
              onClick={() => navigate(`/applications/${application.id}/tracker`)}
              className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open Journey Tracker</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!readiness.isReady || busy}
              onClick={handleSubmitApplication}
              className="px-6 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{busy ? 'Submitting...' : 'Submit Application'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
