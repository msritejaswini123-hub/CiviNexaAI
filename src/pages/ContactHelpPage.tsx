import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Mail, Phone, HelpCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FAQS = [
  {
    q: 'Are the verification checks connected to real Aadhaar or DigiLocker databases?',
    a: 'No. CiviNexa AI is a functional prototype using clearly labeled sample citizen records and simulated document verification. No live external government registry integrations are claimed.',
  },
  {
    q: 'Can the AI Assistant approve or reject my application?',
    a: 'No. CiviNexa Assistant explains eligibility and application steps in English or Telugu, while final decisions always remain with authorized human government officers.',
  },
  {
    q: 'Why does the Readiness Engine stop incomplete applications before submission?',
    a: 'By detecting missing or expired documents (such as an expired or missing Income Certificate) before you submit, CiviNexa AI prevents avoidable back-and-forth delays.',
  },
  {
    q: 'How can I run the Ravi Kumar end-to-end hackathon demonstration?',
    a: 'Use the Citizen Login page and click "Demo Sign-In: Ravi Kumar", or open the Hackathon Demo Guide from the footer/workspace bar to step through all 18 stages.',
  },
];

export function ContactHelpPage() {
  const { navigate } = useAuth();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Citizen Passport Help');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 10) {
      setError('Please enter your name, a valid email address, and a message of at least 10 characters.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12 space-y-10">
      <div className="bg-white border border-slate-200 rounded-2xl p-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
          <HelpCircle className="w-4 h-4" />
          <span>Citizen &amp; Officer Help Desk</span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold text-[#101C35]">
          Contact &amp; Help Center
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Find answers about Citizen Passport reuse, readiness checks, tracking IDs, or submit a demo support inquiry.
        </p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-slate-200 text-sm">
          <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200">
            <div className="font-semibold text-[#101C35] flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#0D8A7C]" />
              <span>Sample Support Desk</span>
            </div>
            <div className="mt-1 text-xs text-slate-600 font-mono">helpdesk@demo.civinexa.org</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200">
            <div className="font-semibold text-[#101C35] flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#0D8A7C]" />
              <span>Demo Helpline</span>
            </div>
            <div className="mt-1 text-xs text-slate-600 font-mono">1800-000-2026 (Sample)</div>
          </div>
          <div className="p-4 rounded-xl bg-[#F4F7FA] border border-slate-200 flex flex-col justify-between">
            <div className="font-semibold text-[#101C35]">Need Instant Answers?</div>
            <button
              type="button"
              onClick={() => navigate('/assistant')}
              className="mt-2 text-left text-xs font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
            >
              Ask CiviNexa AI Assistant (EN / తెలుగు) →
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#101C35]">Frequently Asked Questions</h2>
          <div className="mt-4 divide-y divide-slate-200">
            {FAQS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-[#101C35] cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{item.a}</p>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#101C35]">Send a Support Inquiry</h2>
          {submitted ? (
            <div className="mt-6 p-6 rounded-xl bg-teal-50 border border-teal-200 space-y-3">
              <div className="flex items-center gap-2 text-[#0D8A7C] font-bold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Support Ticket Recorded (Sample)</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700">
                Thank you, {name}. Your inquiry regarding <strong>{topic}</strong> has been logged in this demo session.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="px-4 py-2 rounded-lg bg-[#101C35] text-white text-xs font-semibold cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option>Citizen Passport Help</option>
                  <option>Application Readiness Question</option>
                  <option>Tracking ID Update</option>
                  <option>Officer / Admin Demo Access</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe how we can assist..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] cursor-pointer"
              >
                Submit Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
