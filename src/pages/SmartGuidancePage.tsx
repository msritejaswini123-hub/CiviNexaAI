import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileScan,
  Lock,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { apiRequest } from '../lib/api';
import { DocumentScannerModal } from '../components/DocumentScannerModal';
import type {
  ApplicationRecord,
  CitizenDocument,
  CitizenProfile,
  GovernmentService,
  ReadinessReport,
} from '../types';

export function SmartGuidancePage({ initialServiceId }: { initialServiceId?: string }) {
  const { user, token, navigate, demoSignIn } = useAuth();
  const { language, speakText, supportsTts } = useAccessibility();

  const [services, setServices] = useState<GovernmentService[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId || 'srv_scholarship');
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [documents, setDocuments] = useState<CitizenDocument[]>([]);
  const [consentGranted, setConsentGranted] = useState(true);
  const [statementOfPurpose, setStatementOfPurpose] = useState(
    'Applying with Citizen Passport reusable records for prompt officer review.',
  );

  const [createdApp, setCreatedApp] = useState<ApplicationRecord | null>(null);
  const [readiness, setReadiness] = useState<ReadinessReport | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerDocType, setScannerDocType] = useState('income_certificate');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ services: GovernmentService[] }>('/services')
      .then((res) => {
        setServices(res.services);
        if (initialServiceId && res.services.some((s) => s.id === initialServiceId)) {
          setSelectedServiceId(initialServiceId);
        } else if (!initialServiceId && res.services[0]) {
          setSelectedServiceId(res.services[0].id);
        }
      })
      .catch(() => setServices([]));
  }, [initialServiceId]);

  const loadPassport = useCallback(async () => {
    if (!token || user?.role !== 'citizen') return;
    try {
      const res = await apiRequest<{ profile: CitizenProfile; documents: CitizenDocument[] }>('/passport', {
        token,
      });
      setProfile(res.profile);
      setDocuments(res.documents);
    } catch {
      // ignore if non-citizen
    }
  }, [token, user?.role]);

  useEffect(() => {
    void loadPassport();
  }, [loadPassport]);

  const selectedService = services.find((s) => s.id === selectedServiceId) || services[0] || null;
  const requiredDocs = selectedService?.requirements?.requiredDocuments || [];
  const todayIso = new Date().toISOString().slice(0, 10);

  const missingDocsList = requiredDocs.filter(
    (rd) => !documents.some((d) => d.documentType === rd.documentType && (!rd.mustBeUnexpired || d.expiryDate >= todayIso)),
  );

  const handleContinueFromDiscovery = async () => {
    setError('');
    if (!user || user.role !== 'citizen') {
      navigate('/citizen/login');
      return;
    }
    setStep(2);
  };

  const handleRunReadinessStep = async () => {
    if (!token || !selectedService) return;
    setBusy(true);
    setError('');
    try {
      let app = createdApp;
      if (!app || app.serviceId !== selectedService.id) {
        const res = await apiRequest<{ application: ApplicationRecord; readiness: ReadinessReport }>('/applications', {
          method: 'POST',
          token,
          body: {
            serviceId: selectedService.id,
            grantConsent: consentGranted,
            applicantName: profile?.fullName,
            declaredAnnualIncome: profile?.annualIncome,
            declaredInstitution: profile?.institutionName,
            declaredAcademicPercentage: profile?.academicPercentage,
            statementOfPurpose,
            bankAccountConfirmed: Boolean(profile?.bankAccountLast4),
          },
        });
        app = res.application;
        setCreatedApp(res.application);
        setReadiness(res.readiness);
      } else {
        const res = await apiRequest<{ application: ApplicationRecord; readiness: ReadinessReport }>(
          `/applications/${app.id}/readiness`,
          { method: 'POST', token },
        );
        setCreatedApp(res.application);
        setReadiness(res.readiness);
      }
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate application readiness.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecheckAndAdvance = async () => {
    if (!token || !createdApp) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ application: ApplicationRecord; readiness: ReadinessReport }>(
        `/applications/${createdApp.id}/readiness`,
        { method: 'POST', token },
      );
      setCreatedApp(res.application);
      setReadiness(res.readiness);
      if (res.readiness.isReady) {
        setStep(4);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to re-check readiness.');
    } finally {
      setBusy(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (!token || !createdApp) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ application: ApplicationRecord }>(`/applications/${createdApp.id}/submit`, {
        method: 'POST',
        token,
      });
      setCreatedApp(res.application);
      setStep(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit application.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
              <Sparkles className="w-4 h-4" />
              <span>CiviNexa Smart Guidance · Guided Step-by-Step Assistant</span>
            </div>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
              {language === 'te' ? 'సివినెక్సా స్మార్ట్ మార్గదర్శి' : 'Service Discovery to Submission Wizard'}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Follow one clear step at a time: verify sample eligibility, review your Citizen Passport with consent, resolve missing items, and submit with a live tracking ID.
            </p>
          </div>
          {supportsTts && selectedService && (
            <button
              type="button"
              onClick={() =>
                speakText(
                  `Step ${step}. Selected service: ${selectedService.name}. ${selectedService.eligibilitySummary}`,
                )
              }
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              Read Step Aloud
            </button>
          )}
        </div>

        {/* 5-Step Progress Indicator */}
        <div className="grid grid-cols-5 gap-2 pt-3 border-t border-slate-200 text-xs">
          {[
            { num: 1, label: '1. Discover' },
            { num: 2, label: '2. Consent Review' },
            { num: 3, label: '3. Checklist' },
            { num: 4, label: '4. Submit' },
            { num: 5, label: '5. Track ID' },
          ].map((item) => (
            <div
              key={item.num}
              className={`py-2 px-2.5 rounded-lg text-center font-semibold border ${
                step === item.num
                  ? 'bg-[#101C35] text-white border-[#101C35]'
                  : step > item.num
                    ? 'bg-[#12B8A6]/15 text-[#0D8A7C] border-[#12B8A6]/40'
                    : 'bg-[#F4F7FA] text-slate-500 border-slate-200'
              }`}
            >
              {item.label}
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* STEP 1: Select & Understand Service */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <label htmlFor="guidance-service-select" className="block text-xs font-bold text-[#101C35] mb-2">
              Choose a Sample Government Service
            </label>
            <select
              id="guidance-service-select"
              value={selectedServiceId}
              onChange={(e) => {
                setSelectedServiceId(e.target.value);
                setCreatedApp(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white font-medium"
            >
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.category})
                </option>
              ))}
            </select>
          </div>

          {selectedService && (
            <div className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-4">
              <div className="text-xs text-slate-500">
                <span className="font-mono font-bold text-[#0D8A7C]">{selectedService.code}</span> ·{' '}
                <span>{selectedService.department}</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#101C35]">{selectedService.name}</h2>
              <p className="text-sm text-slate-600">{selectedService.description}</p>

              <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
                <div>
                  <strong className="text-[#101C35]">Sample Eligibility Rules: </strong>
                  <span className="text-slate-700">{selectedService.eligibilitySummary}</span>
                </div>
                <div>
                  <strong className="text-[#101C35]">Required Documents:</strong>
                  <ul className="mt-1.5 space-y-1 text-slate-700">
                    {requiredDocs.map((d) => (
                      <li key={d.documentType}>
                        • <strong>{d.label}</strong> — {d.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            {!user || user.role !== 'citizen' ? (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await demoSignIn('ravi');
                    setStep(2);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer"
                >
                  Sign In as Ravi (Demo) &amp; Continue
                </button>
                <button
                  type="button"
                  onClick={handleContinueFromDiscovery}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] cursor-pointer"
                >
                  Citizen Sign In
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleContinueFromDiscovery}
                className="px-6 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Step 2: Review Saved Citizen Passport</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: Consent-based Passport Review */}
      {step === 2 && profile && selectedService && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
                <UserCheck className="w-4 h-4" />
                <span>Citizen Passport Review ({profile.passportCode})</span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#101C35]">
                Confirm Saved Details &amp; Data Reuse Consent
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/citizen/passport')}
              className="text-xs font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
            >
              Edit Full Passport
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs p-4 rounded-xl bg-[#F4F7FA] border border-slate-200">
            <div>
              <span className="text-slate-500">Full Name</span>
              <div className="font-bold text-[#101C35] mt-0.5">{profile.fullName}</div>
            </div>
            <div>
              <span className="text-slate-500">Annual Household Income</span>
              <div className="font-mono font-bold text-[#101C35] mt-0.5">
                ₹{profile.annualIncome.toLocaleString('en-IN')}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Institution &amp; Score</span>
              <div className="font-bold text-[#101C35] mt-0.5">
                {profile.institutionName} ({profile.academicPercentage}%)
              </div>
            </div>
            <div>
              <span className="text-slate-500">District &amp; State</span>
              <div className="text-[#101C35] mt-0.5">
                {profile.district}, {profile.state}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Bank Reference</span>
              <div className="font-mono text-[#101C35] mt-0.5">
                {profile.bankName} · ****{profile.bankAccountLast4}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Missing Required Docs</span>
              <div className="font-bold text-amber-700 mt-0.5">
                {missingDocsList.length === 0 ? 'All present' : `${missingDocsList.length} missing`}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Statement of Purpose (Editable)
            </label>
            <textarea
              rows={2}
              value={statementOfPurpose}
              onChange={(e) => setStatementOfPurpose(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <label className="p-4 rounded-xl border border-slate-200 bg-white flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={consentGranted}
              onChange={(e) => setConsentGranted(e.target.checked)}
              className="w-4 h-4 mt-0.5 accent-[#12B8A6]"
            />
            <div className="text-xs text-slate-700">
              <div className="font-bold text-[#101C35] flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#0D8A7C]" />
                <span>Grant Explicit Consent for {selectedService.name}</span>
              </div>
              <p className="mt-0.5 text-slate-600">
                I authorize CiviNexa AI to reuse my saved Citizen Passport fields and attached documents for this application. Consent can be revoked anytime.
              </p>
            </div>
          </label>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy || !consentGranted}
              onClick={() => void handleRunReadinessStep()}
              className="px-6 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{busy ? 'Checking Readiness...' : 'Run Deterministic Readiness Check'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Missing Docs & Interactive Checklist */}
      {step === 3 && readiness && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-semibold text-[#0D8A7C]">
                Step 3 · Next-Action Checklist
              </div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#101C35]">{readiness.headline}</h2>
            </div>
            <div className="px-4 py-2 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs">
              Readiness: <strong className="font-mono text-base text-[#101C35]">{readiness.completenessPercentage}%</strong>
            </div>
          </div>

          {!readiness.isReady ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Action Needed Before Submission</div>
                  <p className="mt-0.5">
                    Resolve the checklist item(s) below using the AI Document Scanner or Citizen Passport, then re-verify readiness.
                  </p>
                </div>
              </div>

              {readiness.correctionChecklist.map((item) => (
                <div
                  key={item.stepNumber}
                  className="p-4 rounded-xl border border-slate-200 bg-[#F4F7FA] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-[#101C35]">
                      Step {item.stepNumber}: {item.title}
                    </div>
                    <p className="text-slate-600">{item.reason}</p>
                    <p className="text-[#0D8A7C] font-medium">Next action: {item.suggestedStep}</p>
                  </div>
                  {item.actionType === 'upload_document' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setScannerDocType(item.targetFieldOrDoc || 'income_certificate');
                        setScannerOpen(true);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileScan className="w-3.5 h-3.5" />
                      <span>Scan &amp; Upload Now</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate('/citizen/passport')}
                      className="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#101C35] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Update Passport
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex items-center gap-3 text-sm text-[#0D8A7C] font-medium">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>All mandatory fields and documents are 100% ready for officer review.</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRecheckAndAdvance()}
              className="px-6 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{readiness.isReady ? 'Continue to Final Submission' : 'Re-Check Readiness'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: Final Review & Submit */}
      {step === 4 && createdApp && selectedService && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-xl font-bold text-[#101C35]">
            Step 4 · Confirm &amp; Submit Application
          </h2>
          <p className="text-sm text-slate-600">
            Your application for <strong>{selectedService.name}</strong> has achieved{' '}
            <strong className="text-[#0D8A7C]">100% deterministic readiness</strong>. Submitting forwards your structured file to Officer{' '}
            <strong>{createdApp.assignedOfficerName}</strong> for human-supervised review.
          </p>

          <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 text-xs grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-slate-500">Draft Reference</span>
              <div className="font-mono font-bold text-[#101C35] mt-0.5">{createdApp.trackingId}</div>
            </div>
            <div>
              <span className="text-slate-500">Applicant</span>
              <div className="font-bold text-[#101C35] mt-0.5">{createdApp.formData.applicantName}</div>
            </div>
            <div>
              <span className="text-slate-500">Assigned Officer</span>
              <div className="font-bold text-[#101C35] mt-0.5">{createdApp.assignedOfficerName}</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleFinalSubmit()}
              className="px-6 py-3 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{busy ? 'Submitting...' : 'Submit Application Now'}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: Submission Complete -> Tracker */}
      {step === 5 && createdApp && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <CheckCircle2 className="w-4 h-4" />
            <span>Application Submitted Successfully</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#101C35]">
            Tracking ID: <span className="font-mono text-[#0D8A7C]">{createdApp.trackingId}</span>
          </h2>
          <p className="text-sm text-slate-600">
            Your application has been logged and assigned to {createdApp.assignedOfficerName}. Open the Application Journey Tracker to monitor real-time officer remarks and stage updates.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/applications/${createdApp.id}/tracker`)}
              className="px-6 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Open Application Journey Tracker</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/appointments')}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer"
            >
              Book Optional Verification Slot
            </button>
          </div>
        </div>
      )}

      <DocumentScannerModal
        open={scannerOpen}
        defaultDocType={scannerDocType}
        onClose={() => setScannerOpen(false)}
        onSaved={() => {
          void loadPassport();
          void handleRecheckAndAdvance();
        }}
      />
    </div>
  );
}
