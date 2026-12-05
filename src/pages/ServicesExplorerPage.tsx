import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, FileText, Search, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { GovernmentService, SchemeRecommendation } from '../types';

const CATEGORY_TABS = [
  'All',
  'Education and Scholarships',
  'Certificates',
  'Employment',
  'Welfare Schemes',
  'Financial Assistance',
  'Student Services',
];

export function ServicesExplorerPage() {
  const { user, token, navigate } = useAuth();
  const [services, setServices] = useState<GovernmentService[]>([]);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Smart Scheme Recommendation state
  const [recommendations, setRecommendations] = useState<SchemeRecommendation[]>([]);
  const [usedPassport, setUsedPassport] = useState(false);
  const [recLoading, setRecLoading] = useState(true);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [recAge, setRecAge] = useState('20');
  const [recIncome, setRecIncome] = useState('185000');
  const [recAcademic, setRecAcademic] = useState('86');
  const [recStudent, setRecStudent] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategory !== 'All') params.set('category', selectedCategory);

    apiRequest<{ services: GovernmentService[] }>(`/services?${params.toString()}`)
      .then((res) => setServices(res.services))
      .catch(() => setServices([]))
      .finally(() => setLoading(false));
  }, [query, selectedCategory]);

  useEffect(() => {
    setRecLoading(true);
    apiRequest<{ recommendations: SchemeRecommendation[]; usedProfilePassport: boolean }>('/recommendations', {
      token,
    })
      .then((res) => {
        setRecommendations(res.recommendations);
        setUsedPassport(res.usedProfilePassport);
      })
      .catch(() => setRecommendations([]))
      .finally(() => setRecLoading(false));
  }, [token]);

  const handleRunCustomRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecLoading(true);
    try {
      const res = await apiRequest<{ recommendations: SchemeRecommendation[]; usedProfilePassport: boolean }>(
        '/recommendations',
        {
          method: 'POST',
          token,
          body: {
            age: Number(recAge),
            annualIncome: Number(recIncome),
            academicPercentage: Number(recAcademic),
            isStudent: recStudent,
          },
        },
      );
      setRecommendations(res.recommendations);
      setUsedPassport(res.usedProfilePassport);
    } finally {
      setRecLoading(false);
    }
  };

  const handleApply = (serviceId: string) => {
    if (!user || user.role !== 'citizen') {
      navigate('/citizen/login');
      return;
    }
    navigate(`/apply/${serviceId}`);
  };

  const handleStartGuidance = (serviceId: string) => {
    navigate(`/guidance/${serviceId}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Smart Scheme Recommendation Panel */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
              <Sparkles className="w-4 h-4" />
              <span>
                Smart Scheme Recommendation ·{' '}
                {usedPassport ? 'Matched Using Your Citizen Passport' : 'Sample Criteria Matching'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#101C35]">
              Recommended Services for Your Profile
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Ranked from our predefined sample services catalog. Recommendations are guidance only and never constitute an official eligibility determination.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCustomForm((prev) => !prev)}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {showCustomForm ? 'Hide Custom Criteria' : 'Customize Profile Criteria'}
          </button>
        </div>

        {showCustomForm && (
          <form
            onSubmit={handleRunCustomRecommendation}
            className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
              <input
                type="number"
                value={recAge}
                onChange={(e) => setRecAge(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Income (₹)</label>
              <input
                type="number"
                value={recIncome}
                onChange={(e) => setRecIncome(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Score (%)</label>
              <input
                type="number"
                value={recAcademic}
                onChange={(e) => setRecAcademic(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-mono"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[#101C35] py-2 cursor-pointer">
              <input
                type="checkbox"
                checked={recStudent}
                onChange={(e) => setRecStudent(e.target.checked)}
                className="w-4 h-4 accent-[#12B8A6]"
              />
              <span>Active Student</span>
            </label>
            <button
              type="submit"
              className="py-2.5 px-4 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] cursor-pointer"
            >
              Update Matches
            </button>
          </form>
        )}

        {recLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recommendations.slice(0, 3).map((rec) => (
              <div
                key={rec.service.id}
                className="p-5 rounded-xl border border-slate-200 bg-[#F4F7FA] flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0D8A7C]">{rec.statusLabel}</span>
                    <span className="font-mono font-bold text-[#101C35] tabular-nums">
                      Match {rec.matchScore}%
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#101C35]">{rec.service.name}</h3>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div className="font-semibold text-[#101C35]">Why this is recommended:</div>
                    {rec.reasons.slice(0, 2).map((reason) => (
                      <div key={reason} className="leading-relaxed">
                        • {reason}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">Sample rule match</span>
                  <button
                    type="button"
                    onClick={() => handleStartGuidance(rec.service.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold hover:bg-[#10a897] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Smart Guide</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Catalog Search & Filter Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="text-xs font-semibold text-[#0D8A7C]">
          Sample Public Service Catalog · Fictional Demo Records
        </div>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
          Government Services Explorer
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Search sample public services, inspect eligibility criteria and required documents upfront, and start Smart Guidance or apply directly using your Citizen Passport.
        </p>

        {/* Search & Interactive Filter Bar */}
        <div className="mt-6 space-y-4">
          <div className="relative max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search scholarships, income certificate, transit pass, or welfare..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F4F7FA] rounded-xl border border-slate-200">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-[#101C35] shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-[#101C35]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">No sample services matched your current search or category.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSelectedCategory('All');
            }}
            className="px-4 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {services.map((service) => {
            const isExpanded = expandedId === service.id;
            const reqDocs = service.requirements?.requiredDocuments || [];
            return (
              <div
                key={service.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                    <span className="font-mono font-semibold text-[#0D8A7C]">{service.code}</span>
                    <span aria-hidden="true">·</span>
                    <span>{service.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{service.department}</span>
                  </div>

                  <h2 className="mt-2 font-display text-xl font-bold text-[#101C35]">
                    {service.name}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{service.description}</p>

                  <div className="mt-4 pt-4 border-t border-slate-100 space-y-3 text-xs">
                    <div>
                      <span className="font-semibold text-[#101C35]">Eligibility Criteria: </span>
                      <span className="text-slate-600">{service.eligibilitySummary}</span>
                    </div>

                    <div>
                      <div className="font-semibold text-[#101C35] mb-1">Required Documents:</div>
                      <ul className="space-y-1 text-slate-600">
                        {reqDocs.map((doc) => (
                          <li key={doc.documentType} className="flex items-start gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-[#0D8A7C] shrink-0 mt-0.5" />
                            <span>{doc.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="text-slate-500">{service.estimatedProcessingInfo}</div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 space-y-2 text-xs">
                      <div className="font-semibold text-[#101C35]">Application Procedure</div>
                      <ol className="space-y-1.5 text-slate-600">
                        {service.procedureSteps.map((step, idx) => (
                          <li key={step} className="flex items-start gap-2">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#0D8A7C] shrink-0 mt-0.5" />
                            <span>
                              {idx + 1}. {step}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : service.id)}
                    className="text-xs font-semibold text-slate-600 hover:text-[#101C35] cursor-pointer"
                  >
                    {isExpanded ? 'Hide Procedure' : 'View Steps'}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartGuidance(service.id)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                    >
                      Smart Guidance
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApply(service.id)}
                      className="px-4 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Apply Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
