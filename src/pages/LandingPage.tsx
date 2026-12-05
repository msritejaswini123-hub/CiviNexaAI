import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  FileCheck2,
  LayoutDashboard,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';

interface PublicOverview {
  stats: {
    activeServices: number;
    sampleCitizens: number;
    trackedApplications: number;
    categoriesCount: number;
  };
}

export function LandingPage() {
  const { navigate, demoSignIn } = useAuth();
  const [overview, setOverview] = useState<PublicOverview | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    apiRequest<PublicOverview>('/public/overview')
      .then(setOverview)
      .catch(() => null);
  }, []);

  const handleQuickRaviDemo = async () => {
    setDemoLoading(true);
    try {
      await demoSignIn('ravi');
      navigate('/citizen/dashboard');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="text-xs font-semibold tracking-wide text-[#0D8A7C]">
                The Next Era of Civic Intelligence · Verify Once. Apply Smartly. Govern Efficiently.
              </div>

              <h1
                className="mt-4 font-display font-bold text-[#101C35] tracking-tight leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Government Services, Reimagined with AI.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                One intelligent platform connecting citizens, government services, and administration through reusable Citizen Passports, deterministic readiness checks, and transparent application workflows.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/citizen/register')}
                  className="px-6 py-3 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="px-5 py-3 rounded-lg border border-slate-300 bg-white text-[#101C35] text-sm font-semibold hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Services
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/assistant')}
                  className="px-5 py-3 rounded-lg border border-[#12B8A6]/40 bg-[#12B8A6]/10 text-[#0D8A7C] text-sm font-semibold hover:bg-[#12B8A6]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Try AI Assistant
                </button>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={handleQuickRaviDemo}
                  className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
                >
                  {demoLoading ? 'Opening Demo...' : 'Launch Live Citizen Demo (Ravi Kumar)'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/officer/login')}
                  className="hover:text-[#101C35] cursor-pointer"
                >
                  Officer Portal Login
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => navigate('/admin/login')}
                  className="hover:text-[#101C35] cursor-pointer"
                >
                  Administrator Console
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-[#101C35] relative min-h-[280px] lg:min-h-[420px]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_civic_architecture_1796484465795.jpg"
                    alt="Modern glass and limestone civic administration center representing transparent public services"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                    <ShieldCheck className="w-12 h-12 text-[#12B8A6] mb-3" />
                    <div className="text-lg font-semibold">CiviNexa AI Civic Workspace</div>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101C35]/90 via-[#101C35]/55 to-transparent p-6 text-white">
                  <div className="text-xs text-[#E6B85C] font-semibold">
                    Prototype Workflow Preview · Sample Data Only
                  </div>
                  <div className="mt-1 text-sm sm:text-base font-medium">
                    Pre-verify documents once, detect missing requirements before submission, and keep human officers in control.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column Platform Metrics Strip */}
          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#101C35] tabular-nums">
                {overview?.stats.activeServices ?? 6}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-slate-600">
                Sample Services Configured (Demo)
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#101C35] tabular-nums">
                {overview?.stats.categoriesCount ?? 6}
              </div>
              <div className="mt-1 text-xs sm:text-sm text-slate-600">
                Public Service Categories
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#0D8A7C] tabular-nums">
                100%
              </div>
              <div className="mt-1 text-xs sm:text-sm text-slate-600">
                Deterministic Pre-Submission Checks
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-bold text-[#101C35] tabular-nums">
                EN / తెలుగు
              </div>
              <div className="mt-1 text-xs sm:text-sm text-slate-600">
                Bilingual Service Guidance
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Five Core Innovation Modules */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101C35] tracking-tight">
            Five Integrated Modules for Civic Coordination
          </h2>
          <p className="mt-3 text-slate-600 text-base">
            Built to eliminate repetitive paperwork for citizens while giving government officers verified, structured submissions to review.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#0D8A7C]">01. Citizen Passport</span>
                <UserCheck className="w-5 h-5 text-[#101C35]" />
              </div>
              <h3 className="mt-3 text-xl font-bold text-[#101C35]">
                CiviNexa Citizen Passport
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
                A reusable, consent-based digital citizen profile storing personal, educational, income, address, bank details, and document expiry history. Reuse verified records across services with explicit permission instead of re-entering forms.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Simulated verification · Consent history · Expiry tracking</span>
              <button
                type="button"
                onClick={() => navigate('/citizen/login')}
                className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
              >
                Open Passport
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#0D8A7C]">02. Readiness Engine</span>
                <FileCheck2 className="w-5 h-5 text-[#101C35]" />
              </div>
              <h3 className="mt-3 text-xl font-bold text-[#101C35]">
                Intelligent Application Readiness Engine
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Deterministic rules validate mandatory fields, expired documents, and cross-field discrepancies before submission—generating a clear correction checklist.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
              Rule-based checks · Zero AI policy hallucination
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#0D8A7C]">03. AI Assistant</span>
                <Bot className="w-5 h-5 text-[#101C35]" />
              </div>
              <h3 className="mt-3 text-xl font-bold text-[#101C35]">
                CiviNexa Assistant (English &amp; తెలుగు)
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Bilingual conversational guide with optional voice input and text-to-speech to explain eligibility, required documents, and application status in plain language.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Grounded on sample catalog</span>
              <button
                type="button"
                onClick={() => navigate('/assistant')}
                className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
              >
                Launch Chat
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#0D8A7C]">04. Journey Tracker</span>
                <Compass className="w-5 h-5 text-[#101C35]" />
              </div>
              <h3 className="mt-3 text-xl font-bold text-[#101C35]">
                Smart Application Journey Tracker
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Every submission receives a unique tracking ID and a 7-stage visual progress timeline showing officer remarks and exact citizen actions if corrections are needed.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>7-stage milestone visibility</span>
              <button
                type="button"
                onClick={() => navigate('/tracker')}
                className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
              >
                Track ID
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs font-semibold text-[#0D8A7C]">05. Officer Console</span>
                <LayoutDashboard className="w-5 h-5 text-[#101C35]" />
              </div>
              <h3 className="mt-3 text-xl font-bold text-[#101C35]">
                Smart Government Officer Dashboard
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Provides officers with pre-checked document checklists, AI-assisted readiness summaries, analytics, and audit-logged correction or decision recording.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Human-supervised final decisions</span>
              <button
                type="button"
                onClick={() => navigate('/officer/login')}
                className="font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
              >
                Officer Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Advanced Civic Innovation Suite */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-semibold text-[#0D8A7C]">
              Extended Civic Capabilities · Interactive Prototype
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35] tracking-tight">
              Guided Workflows, Grievances, Knowledge &amp; Simulation
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/guidance')}
            className="px-4 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap w-fit"
          >
            <Sparkles className="w-4 h-4 text-[#12B8A6]" />
            <span>Launch Smart Guidance</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              code: 'Smart Guidance',
              title: 'Step-by-Step Application Wizard',
              desc: 'Move from scheme discovery to consent review, OCR document scan checklist, and tracked filing.',
              icon: Sparkles,
              path: '/guidance',
              action: 'Start Guidance',
            },
            {
              code: 'Grievance AI',
              title: 'AI Grievance Redressal',
              desc: 'Submit bilingual English/Telugu complaints with AI categorization, department routing, and live tracking.',
              icon: ShieldAlert,
              path: '/grievances',
              action: 'File or Track',
            },
            {
              code: 'Appointments',
              title: 'Smart Appointment Booking',
              desc: 'Reserve, reschedule, or cancel department verification slots with notification reminders.',
              icon: CalendarClock,
              path: '/appointments',
              action: 'View Slots',
            },
            {
              code: 'Knowledge Hub',
              title: 'Grounded Knowledge & Simulator',
              desc: 'Inspect cited circular FAQs with unavailability alerts or run the manual vs. CiviNexa workflow simulator.',
              icon: BookOpen,
              path: '/knowledge',
              action: 'Open Hub',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.code}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0D8A7C]">{card.code}</span>
                    <Icon className="w-4 h-4 text-[#101C35]" />
                  </div>
                  <h3 className="mt-3 text-base font-bold text-[#101C35]">{card.title}</h3>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => navigate(card.path)}
                    className="font-semibold text-[#0D8A7C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{card.action}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  {card.code === 'Knowledge Hub' && (
                    <button
                      type="button"
                      onClick={() => navigate('/simulator')}
                      className="font-semibold text-[#101C35] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Activity className="w-3.5 h-3.5" />
                      <span>Simulator</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101C35] tracking-tight">
            How CiviNexa AI Coordinates Every Application
          </h2>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              {
                num: '01',
                title: 'Build Citizen Passport',
                desc: 'Save personal, academic, income, and bank details once with simulated document expiry tracking.',
              },
              {
                num: '02',
                title: 'Discover & Reuse with Consent',
                desc: 'Find eligible sample services or ask CiviNexa Assistant, then authorize field reuse with one click.',
              },
              {
                num: '03',
                title: 'Pass Readiness Check',
                desc: 'Deterministic checks detect missing or expired documents before submission so corrections happen upfront.',
              },
              {
                num: '04',
                title: 'Track Officer Review',
                desc: 'Follow your unique CNX tracking ID through human officer inspection, remarks, and final recording.',
              },
            ].map((step) => (
              <div key={step.num} className="p-6 rounded-xl bg-[#F4F7FA] border border-slate-200">
                <div className="font-mono text-sm font-bold text-[#0D8A7C]">{step.num}</div>
                <h3 className="mt-2 text-base font-bold text-[#101C35]">{step.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Citizen Benefits vs Officer Benefits */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-white border border-slate-200 rounded-xl p-8">
            <div className="text-xs font-semibold text-[#0D8A7C]">For Citizens</div>
            <h3 className="mt-2 text-2xl font-bold text-[#101C35]">
              Zero Repetitive Paperwork, Clear Guidance
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-600">
              {[
                'Reuse verified Citizen Passport details across multiple services with granular consent.',
                'Know immediately why a field or document is required before submitting.',
                'Switch between English and Telugu in CiviNexa Assistant with voice support.',
                'Track every stage from submission to officer review without guesswork.',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#0D8A7C] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#101C35] text-white rounded-xl p-8">
            <div className="text-xs font-semibold text-[#E6B85C]">For Government Officers</div>
            <h3 className="mt-2 text-2xl font-bold">
              Pre-Validated Files, Human Authority
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-300">
              {[
                'Receive applications only after deterministic readiness checks reach 100%.',
                'Review concise AI-assisted readiness briefs alongside raw citizen documents.',
                'Request targeted corrections or record demo decisions with full audit logging.',
                'Monitor service volume and bottleneck stages via live dashboard charts.',
              ].map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#12B8A6] shrink-0 mt-0.5" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-8">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101C35] tracking-tight">
              Experience the End-to-End Civic Workflow
            </h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">
              Register your own citizen account or step directly into Ravi Kumar’s sample Citizen Passport to test eligibility checks, bilingual AI guidance, and officer review.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleQuickRaviDemo}
              className="px-6 py-3 rounded-lg bg-[#12B8A6] text-[#101C35] text-sm font-bold hover:bg-[#10a897] transition-colors cursor-pointer whitespace-nowrap"
            >
              Launch Ravi Demo
            </button>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="px-6 py-3 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] transition-colors cursor-pointer whitespace-nowrap"
            >
              Browse Sample Services
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
