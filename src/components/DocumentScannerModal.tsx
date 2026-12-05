import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileScan, Upload, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { CitizenDocument, DocumentOcrResult } from '../types';

const DOC_TYPES = [
  { value: 'income_certificate', label: 'Household Income Certificate' },
  { value: 'educational_certificate', label: 'Educational Certificate / Marksheet' },
  { value: 'identity_card', label: 'Citizen Identity Card (Sample)' },
  { value: 'bank_passbook', label: 'Bank Account Passbook' },
  { value: 'residence_proof', label: 'Residence / Address Proof' },
];

export function DocumentScannerModal({
  open,
  defaultDocType = 'income_certificate',
  onClose,
  onSaved,
}: {
  open: boolean;
  defaultDocType?: string;
  onClose: () => void;
  onSaved: (doc: CitizenDocument, completeness: number) => void;
}) {
  const { token } = useAuth();
  const [expectedDocType, setExpectedDocType] = useState(defaultDocType);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ocrResult, setOcrResult] = useState<DocumentOcrResult | null>(null);

  // Editable citizen-confirmed fields
  const [title, setTitle] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [issuedDate, setIssuedDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  if (!open) return null;

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedFile) {
      setError('Please select a PDF, JPG, PNG, or TXT file before scanning.');
      return;
    }
    setScanning(true);
    setError('');
    setOcrResult(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('expectedDocType', expectedDocType);

      const res = await apiRequest<DocumentOcrResult>('/documents/scan', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });

      setOcrResult(res);
      setTitle(res.extractedFields.suggestedTitle || `${expectedDocType.replace(/_/g, ' ')} (OCR)`);
      setDocumentNumber(res.extractedFields.documentNumber || '');
      setHolderName(res.extractedFields.holderName || '');
      setIssuedDate(res.extractedFields.issuedDate || new Date().toISOString().slice(0, 10));
      setExpiryDate(res.extractedFields.expiryDate || '2027-12-31');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Document text extraction failed. Please upload a clearer PDF, image, or TXT file.',
      );
    } finally {
      setScanning(false);
    }
  };

  const handleConfirmAndSave = async () => {
    if (!token || !ocrResult) return;
    if (!title.trim()) {
      setError('Please enter or confirm the document title before saving.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('documentType', expectedDocType);
      formData.append('title', title.trim());
      formData.append('documentNumberMasked', documentNumber.trim() || 'OCR-PENDING-REF');
      formData.append('issuedDate', issuedDate || new Date().toISOString().slice(0, 10));
      formData.append('expiryDate', expiryDate || '2027-12-31');
      formData.append('fromOcr', 'true');
      formData.append(
        'extractedSummary',
        `Holder: ${holderName || 'Confirmed by citizen'} · ${ocrResult.extractedText.slice(0, 140)}`,
      );
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      const saved = await apiRequest<{ document: CitizenDocument; completeness: number }>('/passport/documents', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });
      onSaved(saved.document, saved.completeness);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save scanned document.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ocr-scanner-title"
    >
      <div className="fixed inset-0 bg-[#101C35]/60" onClick={onClose} />
      <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
              <FileScan className="w-4 h-4" />
              <span>AI Document Scanner (OCR Assist)</span>
            </div>
            <h2 id="ocr-scanner-title" className="mt-1 font-display text-xl font-bold text-[#101C35]">
              Scan &amp; Confirm Document Text
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Upload PDF, JPG, PNG, or TXT. OCR speeds up data entry for your review—it never certifies or officially verifies a document.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close document scanner"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleScan} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ocr-doc-type" className="block text-xs font-semibold text-slate-700 mb-1">
                Expected Document Category
              </label>
              <select
                id="ocr-doc-type"
                value={expectedDocType}
                onChange={(e) => setExpectedDocType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                {DOC_TYPES.map((dt) => (
                  <option key={dt.value} value={dt.value}>
                    {dt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ocr-file-input" className="block text-xs font-semibold text-slate-700 mb-1">
                Select File (PDF, JPG, PNG, TXT · Max 5 MB)
              </label>
              <input
                id="ocr-file-input"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.txt"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-[#101C35]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={scanning || !selectedFile}
            className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer"
          >
            <FileScan className="w-4 h-4" />
            <span>{scanning ? 'Extracting Text via OCR...' : 'Run AI OCR Extraction'}</span>
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {ocrResult && (
          <div className="space-y-4 pt-4 border-t border-slate-200">
            {/* Explicit non-verification notice */}
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Unverified OCR Extraction Notice</div>
                <p className="mt-0.5">{ocrResult.verificationNotice}</p>
              </div>
            </div>

            {ocrResult.missingOrUnreadable.length > 0 && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                <div className="font-bold">Missing or Unreadable Fields Detected:</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {ocrResult.missingOrUnreadable.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1">
                Extracted Raw Text ({ocrResult.source === 'gemini_ocr' ? 'Gemini Multimodal OCR' : ocrResult.source === 'text_parser' ? 'Plain Text Extract' : 'Demo OCR Fallback'})
              </div>
              <pre className="p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap max-h-36 overflow-y-auto font-mono">
                {ocrResult.extractedText}
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Document Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Holder Name</label>
                <input
                  type="text"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Confirm applicant name"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reference Number</label>
                <input
                  type="text"
                  value={documentNumber}
                  onChange={(e) => setDocumentNumber(e.target.value)}
                  placeholder="Enter reference if unreadable"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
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

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmAndSave()}
                className="px-5 py-2.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? 'Saving to Passport...' : 'Confirm & Save to Citizen Passport'}</span>
              </button>
            </div>
          </div>
        )}

        {!ocrResult && (
          <div className="text-xs text-slate-500 flex items-center gap-2 pt-2 border-t border-slate-100">
            <Upload className="w-3.5 h-3.5 text-[#0D8A7C]" />
            <span>Tip: You can test OCR right away with a scanned image, PDF, or a `.txt` sample containing Name, Number, and Expiry fields.</span>
          </div>
        )}
      </div>
    </div>
  );
}
