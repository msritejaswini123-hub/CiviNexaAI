import { useState } from 'react';
import { Activity, Calculator, Info } from 'lucide-react';

interface ScenarioPreset {
  id: string;
  label: string;
  description: string;
  applicationsCount: number;
  fieldsPerApp: number;
  docsPerApp: number;
  reusableFieldsCount: number;
  missingDocRatePct: number;
  officerCheckMinsPerApp: number;
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'single_scholarship',
    label: 'Single Scholarship Filing',
    description: '1 citizen applying for 1 scholarship scheme with 4 documents and 14 mandatory fields.',
    applicationsCount: 1,
    fieldsPerApp: 14,
    docsPerApp: 4,
    reusableFieldsCount: 12,
    missingDocRatePct: 100,
    officerCheckMinsPerApp: 18,
  },
  {
    id: 'citizen_year',
    label: 'Multi-Service Citizen (3 Schemes)',
    description: '1 citizen applying sequentially for Scholarship, Transit Pass, and Income Certificate.',
    applicationsCount: 3,
    fieldsPerApp: 12,
    docsPerApp: 3,
    reusableFieldsCount: 10,
    missingDocRatePct: 33,
    officerCheckMinsPerApp: 15,
  },
  {
    id: 'district_batch',
    label: 'District Review Batch (50 Files)',
    description: 'Illustrative batch of 50 citizen submissions reviewed by a district verification unit.',
    applicationsCount: 50,
    fieldsPerApp: 12,
    docsPerApp: 4,
    reusableFieldsCount: 10,
    missingDocRatePct: 24,
    officerCheckMinsPerApp: 16,
  },
];

export function ImpactSimulatorPage() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('citizen_year');
  const [applicationsCount, setApplicationsCount] = useState(3);
  const [fieldsPerApp, setFieldsPerApp] = useState(12);
  const [docsPerApp, setDocsPerApp] = useState(3);
  const [reusableFieldsCount, setReusableFieldsCount] = useState(10);
  const [missingDocRatePct, setMissingDocRatePct] = useState(33);
  const [officerCheckMinsPerApp, setOfficerCheckMinsPerApp] = useState(15);

  const applyPreset = (preset: ScenarioPreset) => {
    setSelectedPresetId(preset.id);
    setApplicationsCount(preset.applicationsCount);
    setFieldsPerApp(preset.fieldsPerApp);
    setDocsPerApp(preset.docsPerApp);
    setReusableFieldsCount(preset.reusableFieldsCount);
    setMissingDocRatePct(preset.missingDocRatePct);
    setOfficerCheckMinsPerApp(preset.officerCheckMinsPerApp);
  };

  // Transparent deterministic simulation formulas (clearly labeled illustrative)
  const clampedReusable = Math.min(reusableFieldsCount, fieldsPerApp);
  const incompleteAppsEstimate = Math.round((applicationsCount * missingDocRatePct) / 100);

  // Manual Workflow Model
  const manualFieldEntries = applicationsCount * fieldsPerApp;
  const manualRepeatedEntries = Math.max(0, (applicationsCount - 1) * clampedReusable);
  const manualDocsUploaded = applicationsCount * docsPerApp;
  const manualCheckingSteps = applicationsCount * (docsPerApp + 3) + incompleteAppsEstimate * 2;
  const manualOfficerMinutes = applicationsCount * officerCheckMinsPerApp + incompleteAppsEstimate * 10;

  // CiviNexa AI Workflow Model (Verify Once in Citizen Passport + Readiness Pre-Check)
  const civinexaFieldEntries =
    clampedReusable + applicationsCount * Math.max(1, fieldsPerApp - clampedReusable);
  const civinexaRepeatedEntries = 0; // Saved once in Citizen Passport, reused with consent
  const civinexaDocsUploaded = Math.min(manualDocsUploaded, docsPerApp + Math.max(0, applicationsCount - 1));
  const civinexaCheckingSteps = applicationsCount * 2; // Pre-verified readiness summary + final human officer sign-off
  const civinexaPreSubmissionCatches = incompleteAppsEstimate; // Detected before officer submission
  const civinexaOfficerMinutes = Math.round(applicationsCount * (officerCheckMinsPerApp * 0.45));

  const fieldEntryReductionPct =
    manualFieldEntries > 0
      ? Math.round(((manualFieldEntries - civinexaFieldEntries) / manualFieldEntries) * 100)
      : 0;
  const workloadReductionPct =
    manualOfficerMinutes > 0
      ? Math.round(((manualOfficerMinutes - civinexaOfficerMinutes) / manualOfficerMinutes) * 100)
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
          <Activity className="w-4 h-4" />
          <span>CiviNexa Impact Simulator · Illustrative Workflow Model (Demo Calculations Only)</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
          Manual Workflow vs. CiviNexa AI Workflow Simulator
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
          Configure demo parameters below to compare repetitive data entry, upfront missing-document detection, checking steps, and officer review workload. All outputs are illustrative math models—not real-world government statistics or SLA guarantees.
        </p>
      </div>

      {/* Scenario Presets & Sliders */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm font-bold text-[#101C35]">Choose a Configurable Demo Scenario</div>
          <div className="flex flex-wrap gap-2">
            {SCENARIO_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  selectedPresetId === preset.id
                    ? 'bg-[#101C35] text-white border-[#101C35]'
                    : 'bg-[#F4F7FA] text-[#101C35] border-slate-200 hover:border-[#12B8A6]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4 border-t border-slate-200 text-xs">
          <div>
            <div className="flex justify-between font-semibold text-[#101C35] mb-1">
              <label htmlFor="sim-apps">Simulated Applications</label>
              <span className="font-mono">{applicationsCount}</span>
            </div>
            <input
              id="sim-apps"
              type="range"
              min={1}
              max={100}
              value={applicationsCount}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setApplicationsCount(Number(e.target.value));
              }}
              className="w-full accent-[#12B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-[#101C35] mb-1">
              <label htmlFor="sim-fields">Fields per Application</label>
              <span className="font-mono">{fieldsPerApp}</span>
            </div>
            <input
              id="sim-fields"
              type="range"
              min={4}
              max={30}
              value={fieldsPerApp}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setFieldsPerApp(Number(e.target.value));
              }}
              className="w-full accent-[#12B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-[#101C35] mb-1">
              <label htmlFor="sim-reusable">Reusable Passport Fields</label>
              <span className="font-mono">{clampedReusable}</span>
            </div>
            <input
              id="sim-reusable"
              type="range"
              min={1}
              max={fieldsPerApp}
              value={clampedReusable}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setReusableFieldsCount(Number(e.target.value));
              }}
              className="w-full accent-[#12B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-[#101C35] mb-1">
              <label htmlFor="sim-docs">Required Docs per Service</label>
              <span className="font-mono">{docsPerApp}</span>
            </div>
            <input
              id="sim-docs"
              type="range"
              min={1}
              max={8}
              value={docsPerApp}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setDocsPerApp(Number(e.target.value));
              }}
              className="w-full accent-[#12B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-[#101C35] mb-1">
              <label htmlFor="sim-missing">Simulated Missing-Doc Rate (%)</label>
              <span className="font-mono">{missingDocRatePct}%</span>
            </div>
            <input
              id="sim-missing"
              type="range"
              min={0}
              max={100}
              value={missingDocRatePct}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setMissingDocRatePct(Number(e.target.value));
              }}
              className="w-full accent-[#12B8A6]"
            />
          </div>

          <div>
            <div className="flex justify-between font-semibold text-[#101C35] mb-1">
              <label htmlFor="sim-mins">Manual Officer Mins / File</label>
              <span className="font-mono">{officerCheckMinsPerApp} min</span>
            </div>
            <input
              id="sim-mins"
              type="range"
              min={5}
              max={40}
              value={officerCheckMinsPerApp}
              onChange={(e) => {
                setSelectedPresetId('custom');
                setOfficerCheckMinsPerApp(Number(e.target.value));
              }}
              className="w-full accent-[#12B8A6]"
            />
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="text-xs font-semibold text-slate-500">
            Simulated Baseline · Traditional Manual Workflow
          </div>
          <h2 className="font-display text-xl font-bold text-[#101C35]">Manual Paper / Form Re-Entry</h2>

          <div className="divide-y divide-slate-200 text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Total Form Field Entries</span>
              <strong className="font-mono text-[#101C35] tabular-nums">{manualFieldEntries}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Repeated Data-Entry Steps</span>
              <strong className="font-mono text-amber-700 tabular-nums">{manualRepeatedEntries}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Post-Submission Correction Loops</span>
              <strong className="font-mono text-red-700 tabular-nums">{incompleteAppsEstimate}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Manual Document &amp; Field Checking Steps</span>
              <strong className="font-mono text-[#101C35] tabular-nums">{manualCheckingSteps}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-600">Simulated Officer Workload</span>
              <strong className="font-mono text-[#101C35] tabular-nums">{manualOfficerMinutes} mins</strong>
            </div>
          </div>
        </div>

        <div className="bg-[#101C35] text-white rounded-2xl p-6 space-y-4">
          <div className="text-xs font-semibold text-[#E6B85C]">
            Simulated Model · CiviNexa AI Coordinated Workflow
          </div>
          <h2 className="font-display text-xl font-bold">Passport Reuse + Readiness Engine</h2>

          <div className="divide-y divide-white/10 text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-300">Total Form Field Entries ({fieldEntryReductionPct}% less)</span>
              <strong className="font-mono text-[#12B8A6] tabular-nums">{civinexaFieldEntries}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-300">Repeated Data-Entry Steps</span>
              <strong className="font-mono text-[#12B8A6] tabular-nums">{civinexaRepeatedEntries}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-300">Missing Docs Caught Before Submission</span>
              <strong className="font-mono text-[#E6B85C] tabular-nums">{civinexaPreSubmissionCatches}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-300">Pre-Validated Officer Check Steps</span>
              <strong className="font-mono text-[#12B8A6] tabular-nums">{civinexaCheckingSteps}</strong>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-slate-300">Simulated Officer Workload ({workloadReductionPct}% lower)</span>
              <strong className="font-mono text-[#12B8A6] tabular-nums">{civinexaOfficerMinutes} mins</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Transparent Calculations & Simulation Disclaimer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#101C35] text-sm">
          <Calculator className="w-4 h-4 text-[#0D8A7C]" />
          <span>Transparent Simulation Formulas (Sample Model Only)</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-600 font-mono">
          <div className="p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 space-y-1">
            <div>Manual Field Entries = Apps × Fields ({applicationsCount} × {fieldsPerApp} = {manualFieldEntries})</div>
            <div>Repeated Entries = (Apps - 1) × Reusable ({Math.max(0, applicationsCount - 1)} × {clampedReusable} = {manualRepeatedEntries})</div>
            <div>Manual Checking = Apps × (Docs + 3) + Incomplete × 2 = {manualCheckingSteps} steps</div>
          </div>
          <div className="p-3 rounded-lg bg-[#F4F7FA] border border-slate-200 space-y-1">
            <div>CiviNexa Entries = Reusable + Apps × (Fields - Reusable) = {civinexaFieldEntries}</div>
            <div>Pre-Submission Detections = round(Apps × Missing%) = {civinexaPreSubmissionCatches} caught upfront</div>
            <div>CiviNexa Workload = round(Apps × 0.45 × ManualMins) = {civinexaOfficerMinutes} mins</div>
          </div>
        </div>
        <div className="flex items-start gap-2 text-slate-500 pt-1">
          <Info className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-0.5" />
          <span>
            Disclaimer: All figures above are deterministic mathematical simulations computed strictly from the adjustable demo parameters to illustrate workflow differences. Human officers always retain final authority.
          </span>
        </div>
      </div>
    </div>
  );
}
