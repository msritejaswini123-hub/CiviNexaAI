import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CitizenDocument, CitizenProfile, GovernmentService } from '../types';

export function ApplicationFormPage({ serviceId }: { serviceId: string }) {
  const { token, navigate } = useAuth();
  const [service, setService] = useState<GovernmentService | null>(null);
  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [documents, setDocuments] = useState<CitizenDocument[]>([]);

  const [grantConsent, setGrantConsent] = useState(true);
  const [applicantName, setApplicantName] = useState('');
  const [declaredAnnualIncome, setDeclaredAnnualIncome] = useState(0);
  const [declaredInstitution, setDeclaredInstitution] = useState('');
  const [declaredAcademicPercentage, setDeclaredAcademicPercentage] = useState(0);
  const [statementOfPurpose, setStatementOfPurpose] = useState('');
  const [bankAccountConfirmed, setBankAccountConfirmed] = useState(true);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([
      apiRequest<{ service: GovernmentService; requirements: GovernmentService['requirements'] }>(
        `/services/${serviceId}`,
      ),
      apiRequest<{ profile: CitizenProfile; documents: CitizenDocument[] }>('/passport', { token }),
    ])
      .then(([srvRes, passRes]) => {
        const mergedService: GovernmentService = {
          ...srvRes.service,
          requirements: srvRes.requirements,
        };
        setService(mergedService);
        setProfile(passRes.profile);
        setDocuments(passRes.documents);

        // Pre-fill from Citizen Passport
        setApplicantName(passRes.profile.fullName);
        setDeclaredAnnualIncome(passRes.profile.annualIncome);
        setDeclaredInstitution(passRes.profile.institutionName);
        setDeclaredAcademicPercentage(passRes.profile.academicPercentage);
        setBankAccountConfirmed(Boolean(passRes.profile.bankAccountLast4));
        setStatementOfPurpose(`Application for ${mergedService.name} using saved Citizen Passport records.`);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not initialize application form.'))
      .finally(() => setLoading(false));
  }, [serviceId, token]);

  const handleCreateAndCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !service) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{ application: { id: string } }>('/applications', {
        method: 'POST',
        token,
        body: {
          serviceId: service.id,
          grantConsent,
          applicantName,
          declaredAnnualIncome,
          declaredInstitution,
          declaredAcademicPercentage,
          statementOfPurpose,
          bankAccountConfirmed,
        },
      });
      navigate(`/applications/${res.application.id}/readiness`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate application readiness.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">Loading service &amp; Citizen Passport...</div>;
  }

  if (!service || !profile) {
    return (
      <div className="p-8 bg-white border border-slate-200 rounded-2xl space-y-3">
        <div className="text-sm text-red-700">{error || 'Service or Citizen Passport not found.'}</div>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="px-4 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold cursor-pointer"
        >
          Back to Services Explorer
        </button>
      </div>
    );
  }

  const reqDocs = service.requirements?.requiredDocuments || [];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="text-xs font-semibold text-[#0D8A7C]">
          {service.code} · {service.category} · Sample Application Form
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
          {service.name}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{service.eligibilitySummary}</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleCreateAndCheck} className="space-y-6">
        {/* Consent Authorization */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#0D8A7C] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#101C35]">
                Consent-Based Citizen Passport Reuse
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Your saved Citizen Passport ({profile.passportCode}) can pre-fill your personal, educational, income, and bank fields for this application.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={grantConsent}
              onChange={(e) => setGrantConsent(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#12B8A6]"
            />
            <span className="text-xs sm:text-sm text-[#101C35]">
              <strong>I grant consent</strong> to reuse my verified Citizen Passport profile fields and matching documents for <strong>{service.name}</strong>. I can revoke consent anytime from my Citizen Passport.
            </span>
          </label>
        </div>

        {/* Pre-filled Application Details */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="pb-3 border-b border-slate-200">
            <h2 className="font-display text-lg font-bold text-[#101C35]">Application Declarations</h2>
            <p className="text-xs text-slate-500">
              Pre-filled from your Citizen Passport. The Readiness Engine checks consistency across these values.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Applicant Full Name</label>
              <input
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Declared Annual Household Income (₹)
              </label>
              <input
                type="number"
                required
                value={declaredAnnualIncome}
                onChange={(e) => setDeclaredAnnualIncome(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                School / University Name
              </label>
              <input
                type="text"
                value={declaredInstitution}
                onChange={(e) => setDeclaredInstitution(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Latest Academic Percentage (%)
              </label>
              <input
                type="number"
                step="0.1"
                value={declaredAcademicPercentage}
                onChange={(e) => setDeclaredAcademicPercentage(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Statement of Purpose / Application Note
              </label>
              <textarea
                rows={3}
                value={statementOfPurpose}
                onChange={(e) => setStatementOfPurpose(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={bankAccountConfirmed}
              onChange={(e) => setBankAccountConfirmed(e.target.checked)}
              className="h-4 w-4 accent-[#12B8A6]"
            />
            <span>
              Confirm bank account ending <span className="font-mono font-semibold">{profile.bankAccountLast4 || 'N/A'}</span> ({profile.bankIfsc || 'IFSC unset'}) for disbursement workflows if applicable.
            </span>
          </label>
        </div>

        {/* Required Documents Preview from Passport Vault */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101C35]">
              Required Documents Check (from Citizen Passport)
            </h2>
            <p className="text-xs text-slate-500">
              Matching documents in your vault will be attached automatically; missing items will be flagged in your Readiness Report.
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {reqDocs.map((req) => {
              const matched = documents.find((d) => d.documentType === req.documentType);
              return (
                <div key={req.documentType} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-[#101C35]">{req.label}</div>
                      <div className="text-xs text-slate-500">{req.reason}</div>
                    </div>
                  </div>
                  <div className="text-xs font-semibold shrink-0">
                    {matched ? (
                      <span className="text-[#0D8A7C] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Found in Passport</span>
                      </span>
                    ) : (
                      <span className="text-amber-700">Missing in Passport</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <span>{submitting ? 'Checking Readiness...' : 'Save Draft & Run Readiness Engine'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
