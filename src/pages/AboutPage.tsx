import { ShieldCheck, Scale, Eye, Lock, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AboutPage() {
  const { navigate } = useAuth();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12 space-y-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10">
        <div className="text-xs font-semibold text-[#0D8A7C]">About the Platform</div>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#101C35] tracking-tight">
          CiviNexa AI: The Next Era of Civic Intelligence
        </h1>
        <p className="mt-4 text-slate-600 text-base leading-relaxed max-w-3xl">
          CiviNexa AI is an integrated citizen service coordination and government administration prototype designed to eliminate repetitive paperwork, prevent incomplete submissions, and support human officers with transparent workflow intelligence.
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-8 border-t border-slate-200">
          <div>
            <div className="text-sm font-bold text-[#101C35]">Verify Once</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Citizens maintain one reusable, consent-governed Citizen Passport with document expiry tracking.
            </p>
          </div>
          <div>
            <div className="text-sm font-bold text-[#101C35]">Apply Smartly</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              A deterministic Readiness Engine validates mandatory fields and documents before submission.
            </p>
          </div>
          <div>
            <div className="text-sm font-bold text-[#101C35]">Govern Efficiently</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Officers receive structured checklists, AI-assisted summaries, and full audit trails while retaining final decision authority.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10">
        <h2 className="font-display text-2xl font-bold text-[#101C35]">
          Responsible AI &amp; Privacy Architecture
        </h2>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            {
              icon: Lock,
              title: 'Consent-First Data Reuse',
              desc: 'Saved Citizen Passport fields are shared with a service only after explicit citizen consent, which can be inspected and revoked at any time.',
            },
            {
              icon: Scale,
              title: 'Deterministic Rules Over Black-Box AI',
              desc: 'Eligibility thresholds and mandatory document checks are computed by deterministic server rules. AI explains results in plain English or Telugu without inventing policies.',
            },
            {
              icon: UserCheck,
              title: 'Human-Supervised Decisions',
              desc: 'CiviNexa AI never issues automatic approvals or rejections. Authorized human officers review evidence, request corrections, and record every final decision.',
            },
            {
              icon: Eye,
              title: 'Prototype & Sample Data Transparency',
              desc: 'All citizen profiles, verification badges, and service schemes in this prototype are clearly marked sample records—no external Aadhaar, DigiLocker, or official government APIs are claimed.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="p-5 rounded-xl bg-[#F4F7FA] border border-slate-200">
                <Icon className="w-5 h-5 text-[#0D8A7C]" />
                <h3 className="mt-3 text-base font-bold text-[#101C35]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-[#0D8A7C]" />
            <span>Every mutation is recorded in the Administrator Audit Log.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] cursor-pointer"
          >
            Explore Sample Services
          </button>
        </div>
      </div>
    </div>
  );
}
