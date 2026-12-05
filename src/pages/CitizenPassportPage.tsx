import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileScan,
  FileText,
  History,
  Lock,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest, formatDateTime } from '../lib/api';
import { DocumentScannerModal } from '../components/DocumentScannerModal';
import type { CitizenDocument, CitizenProfile, ConsentRecord } from '../types';

const DOC_TYPES = [
  { value: 'identity_card', label: 'Citizen Identity Card (Sample)' },
  { value: 'educational_certificate', label: 'Educational Certificate / Marksheet' },
  { value: 'income_certificate', label: 'Household Income Certificate' },
  { value: 'bank_passbook', label: 'Bank Account Passbook' },
  { value: 'residence_proof', label: 'Residence / Address Proof' },
];

export function CitizenPassportPage() {
  const { token, navigate } = useAuth();
  const [profile, setProfile] = useState<CitizenProfile | null>(null);
  const [documents, setDocuments] = useState<CitizenDocument[]>([]);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [completeness, setCompleteness] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // Document upload form
  const [docType, setDocType] = useState('income_certificate');
  const [docTitle, setDocTitle] = useState('Official Household Income Certificate (Sample)');
  const [docNumber, setDocNumber] = useState('INC-2026-WGL-4410');
  const [issuedDate, setIssuedDate] = useState('2026-10-01');
  const [expiryDate, setExpiryDate] = useState('2027-09-30');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const loadPassport = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiRequest<{
        profile: CitizenProfile;
        documents: CitizenDocument[];
        consents: ConsentRecord[];
        completeness: number;
      }>('/passport', { token });
      setProfile(data.profile);
      setDocuments(data.documents);
      setConsents(data.consents);
      setCompleteness(data.completeness);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Citizen Passport.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadPassport();
  }, [loadPassport]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !profile) return;
    setSaving(true);
    setError('');
    setStatusMessage('');
    try {
      const res = await apiRequest<{ profile: CitizenProfile; completeness: number }>('/passport', {
        method: 'PUT',
        token,
        body: profile,
      });
      setProfile(res.profile);
      setCompleteness(res.completeness);
      setStatusMessage('Citizen Passport updated and ready for consent-based service reuse.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setUploading(true);
    setError('');
    setStatusMessage('');
    try {
      const formData = new FormData();
      formData.append('documentType', docType);
      formData.append('title', docTitle);
      formData.append('documentNumberMasked', docNumber);
      formData.append('issuedDate', issuedDate);
      formData.append('expiryDate', expiryDate);
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const res = await apiRequest<{ document: CitizenDocument; completeness: number }>('/passport/documents', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });
      setDocuments((prev) => [res.document, ...prev]);
      setCompleteness(res.completeness);
      setSelectedFile(null);
      setStatusMessage(`Added "${res.document.title}" to your Citizen Passport vault.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!token) return;
    setError('');
    try {
      await apiRequest(`/passport/documents/${docId}`, { method: 'DELETE', token });
      setDocuments((prev) => prev.filter((d) => d.id !== docId));
      setStatusMessage('Document removed from Citizen Passport.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove document.');
    }
  };

  const handlePreviewDoc = async (doc: CitizenDocument) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/uploads/${doc.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Unable to preview document.');
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = doc.fileName || `${doc.documentType}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document preview failed.');
    }
  };

  const handleRevokeConsent = async (consentId: string) => {
    if (!token) return;
    try {
      const res = await apiRequest<{ consent: ConsentRecord }>(`/passport/consents/${consentId}/revoke`, {
        method: 'POST',
        token,
      });
      setConsents((prev) => prev.map((c) => (c.id === consentId ? res.consent : c)));
      setStatusMessage('Data-sharing consent revoked.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not revoke consent.');
    }
  };

  if (loading || !profile) {
    return <div className="p-8 bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">Loading Citizen Passport...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Header & Completeness Indicator */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="text-xs font-semibold text-[#0D8A7C]">
            Module 1 · Reusable Citizen Identity Profile (Simulated Verification)
          </div>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
            CiviNexa Citizen Passport
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Passport ID: <span className="font-mono font-semibold text-[#101C35]">{profile.passportCode}</span> · Last updated {formatDateTime(profile.updatedAt)}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="min-w-[180px]">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 mb-1.5">
              <span>Profile Completeness</span>
              <span className="font-mono text-[#101C35] tabular-nums">{completeness}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-[#12B8A6] transition-all"
                style={{ width: `${completeness}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="px-4 py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] cursor-pointer whitespace-nowrap"
          >
            Apply with Passport
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-[#0D8A7C] font-medium">
          {statusMessage}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>
      )}

      {/* Profile Editor */}
      <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-bold text-[#101C35]">
              Personal, Educational, Income &amp; Bank Details
            </h2>
            <p className="text-xs text-slate-500">
              Sample citizen records stored securely for consent-based reuse across government service applications.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Passport'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Legal Name</label>
            <input
              type="text"
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
            <input
              type="date"
              value={profile.dateOfBirth}
              onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Address</label>
            <input
              type="text"
              value={profile.addressLine}
              onChange={(e) => setProfile({ ...profile, addressLine: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
            <input
              type="text"
              value={profile.district}
              onChange={(e) => setProfile({ ...profile, district: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
            <input
              type="text"
              value={profile.state}
              onChange={(e) => setProfile({ ...profile, state: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Education Level</label>
            <input
              type="text"
              value={profile.educationLevel}
              onChange={(e) => setProfile({ ...profile, educationLevel: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School / University Name</label>
            <input
              type="text"
              value={profile.institutionName}
              onChange={(e) => setProfile({ ...profile, institutionName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Score (%)</label>
            <input
              type="number"
              step="0.1"
              value={profile.academicPercentage}
              onChange={(e) => setProfile({ ...profile, academicPercentage: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Occupation</label>
            <input
              type="text"
              value={profile.occupation}
              onChange={(e) => setProfile({ ...profile, occupation: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Household Income (₹)</label>
            <input
              type="number"
              value={profile.annualIncome}
              onChange={(e) => setProfile({ ...profile, annualIncome: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
            <input
              type="text"
              value={profile.bankName}
              onChange={(e) => setProfile({ ...profile, bankName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Account Last 4 Digits</label>
            <input
              type="text"
              maxLength={4}
              value={profile.bankAccountLast4}
              onChange={(e) => setProfile({ ...profile, bankAccountLast4: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Bank IFSC Code</label>
            <input
              type="text"
              value={profile.bankIfsc}
              onChange={(e) => setProfile({ ...profile, bankIfsc: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>
        </div>
      </form>

      {/* Document Vault + Upload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="pb-4 border-b border-slate-200">
            <h2 className="font-display text-lg font-bold text-[#101C35]">Verified Document Vault</h2>
            <p className="text-xs text-slate-500">
              Simulated verification status, expiry dates, and audit history for reusable documents.
            </p>
          </div>

          <div className="divide-y divide-slate-200 mt-2">
            {documents.map((doc) => {
              const isExpired = doc.verificationStatus === 'expired' || doc.expiryDate < new Date().toISOString().slice(0, 10);
              return (
                <div key={doc.id} className="py-4 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-1" />
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#101C35] truncate">{doc.title}</div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                          <span className="font-mono">{doc.documentNumberMasked}</span>
                          <span aria-hidden="true">·</span>
                          <span>Source: {doc.verificationSource}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePreviewDoc(doc)}
                        className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryId(expandedHistoryId === doc.id ? null : doc.id)
                        }
                        className="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>History</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        aria-label={`Remove ${doc.title}`}
                        className="p-1.5 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pl-6">
                    <span
                      className={`font-semibold inline-flex items-center gap-1 ${
                        isExpired
                          ? 'text-red-600'
                          : doc.verificationStatus === 'ocr_extracted_unverified'
                            ? 'text-amber-700'
                            : 'text-[#0D8A7C]'
                      }`}
                    >
                      {isExpired || doc.verificationStatus === 'ocr_extracted_unverified' ? (
                        <Clock className="w-3.5 h-3.5" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isExpired
                          ? 'Expired Document'
                          : doc.verificationStatus === 'ocr_extracted_unverified'
                            ? 'OCR Extracted (Unverified — Official Check Pending)'
                            : 'Verified (Simulated)'}
                      </span>
                    </span>
                    <span className="text-slate-500 font-mono">Expires: {doc.expiryDate}</span>
                    <span className="text-slate-500">Updated: {formatDateTime(doc.lastUpdatedAt)}</span>
                  </div>

                  {expandedHistoryId === doc.id && (
                    <div className="ml-6 mt-2 p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 space-y-1.5 text-xs">
                      <div className="font-semibold text-[#101C35]">Document History</div>
                      {doc.history.length === 0 ? (
                        <div className="text-slate-500">Initial record imported with Passport.</div>
                      ) : (
                        doc.history.map((h) => (
                          <div key={h.id} className="text-slate-600">
                            <span className="font-mono text-[11px] text-slate-500">{formatDateTime(h.timestamp)}</span> — {h.action}: {h.note}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleUploadDocument} className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="pb-3 border-b border-slate-200 flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#101C35]">Upload or Scan Document</h2>
              <p className="text-xs text-slate-500">
                Files are stored privately on the server. Use AI OCR to auto-read fields from PDFs or images.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="px-3 py-2 rounded-lg border border-[#12B8A6] bg-[#12B8A6]/10 text-[#0D8A7C] text-xs font-bold hover:bg-[#12B8A6]/20 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileScan className="w-3.5 h-3.5" />
              <span>AI OCR Scanner</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Category</label>
            <select
              value={docType}
              onChange={(e) => {
                setDocType(e.target.value);
                const found = DOC_TYPES.find((d) => d.value === e.target.value);
                if (found) setDocTitle(found.label);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            >
              {DOC_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Document Title</label>
            <input
              type="text"
              required
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reference Number (Masked)</label>
            <input
              type="text"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Issued Date</label>
              <input
                type="date"
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry Date</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Attach File (Optional PDF, JPG, PNG, TXT)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.txt"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-[#101C35] hover:file:bg-slate-200"
            />
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="w-full py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Saving Document...' : 'Add Document to Citizen Passport'}</span>
          </button>
        </form>
      </div>

      {/* Consent-Based Information Sharing History */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex items-center gap-2 pb-4 border-b border-slate-200">
          <Lock className="w-4 h-4 text-[#0D8A7C]" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#101C35]">Consent-Based Sharing Ledger</h2>
            <p className="text-xs text-slate-500">
              Every service that reuses your Citizen Passport data appears here with granular revocation control.
            </p>
          </div>
        </div>

        {consents.length === 0 ? (
          <p className="py-6 text-xs text-slate-500">
            No service consents granted yet. Consent is requested when you apply for a service.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 mt-2">
            {consents.map((c) => (
              <div key={c.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-bold text-[#101C35]">{c.serviceName}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{c.purpose}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {c.granted && !c.revokedAt
                      ? `Active Consent · Granted ${formatDateTime(c.grantedAt)}`
                      : `Revoked ${formatDateTime(c.revokedAt)}`}
                  </div>
                </div>
                {c.granted && !c.revokedAt && (
                  <button
                    type="button"
                    onClick={() => handleRevokeConsent(c.id)}
                    className="px-3.5 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    Revoke Consent
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <DocumentScannerModal
        open={scannerOpen}
        defaultDocType={docType}
        onClose={() => setScannerOpen(false)}
        onSaved={(newDoc, newCompleteness) => {
          setDocuments((prev) => [newDoc, ...prev]);
          setCompleteness(newCompleteness);
          setStatusMessage(
            `Saved "${newDoc.title}" from OCR confirmation (marked unverified pending official officer check).`,
          );
        }}
      />
    </div>
  );
}
