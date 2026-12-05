import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../lib/api';
import type { GovernmentService } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'gemini' | 'demo_fallback';
  disclaimer?: string;
  recommendedServices?: GovernmentService[];
}

const SAMPLE_QUESTIONS_EN = [
  'How can I apply for a scholarship?',
  'What documents are required for this service?',
  'Am I eligible according to the sample eligibility rules?',
  'How can I track my application?',
  'Why is my application incomplete?',
];

const SAMPLE_QUESTIONS_TE = [
  'ఉపకార వేతనం (Scholarship) కోసం ఎలా దరఖాస్తు చేయాలి?',
  'ఈ సేవకు ఏ పత్రాలు అవసరం?',
  'నమూనా అర్హత నియమాల ప్రకారం నేను అర్హుడినా?',
  'నా దరఖాస్తు స్థితిని ఎలా ట్రాక్ చేయాలి?',
];

export function AssistantPage() {
  const { token, user, navigate } = useAuth();
  const [language, setLanguage] = useState<'en' | 'te'>('en');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hello! I am CiviNexa Assistant. Ask me in English or తెలుగు about sample government services, eligibility rules, required documents, or tracking your application.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const supportsSpeechRecognition =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  const supportsTts = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;
    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await apiRequest<{
        reply: string;
        source: 'gemini' | 'demo_fallback';
        disclaimer: string;
        recommendedServices: GovernmentService[];
      }>('/assistant/chat', {
        method: 'POST',
        token,
        body: {
          message: trimmed,
          language,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        },
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          source: res.source,
          disclaimer: res.disclaimer,
          recommendedServices: res.recommendedServices,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach CiviNexa Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleVoice = () => {
    if (!supportsSpeechRecognition) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!RecognitionCtor) return;

    const rec = new RecognitionCtor();
    rec.lang = language === 'te' ? 'te-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleSpeak = (text: string) => {
    if (!supportsTts) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'te' ? 'te-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const prompts = language === 'te' ? SAMPLE_QUESTIONS_TE : SAMPLE_QUESTIONS_EN;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
            <Bot className="w-4 h-4" />
            <span>Module 3 · Multilingual Service Guidance</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#101C35]">CiviNexa Assistant</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600">
            Grounded on the sample service catalog. Never fabricates official policy or approves applications.
          </p>
        </div>

        {/* Language Toggle */}
        <div className="flex items-center gap-1 p-1 bg-[#F4F7FA] rounded-xl border border-slate-200 shrink-0">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              language === 'en' ? 'bg-white text-[#101C35] shadow-sm border border-slate-200' : 'text-slate-600'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('te')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              language === 'te' ? 'bg-white text-[#101C35] shadow-sm border border-slate-200' : 'text-slate-600'
            }`}
          >
            తెలుగు (Telugu)
          </button>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="flex flex-wrap gap-2">
        {prompts.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void sendMessage(q)}
            className="px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-[#101C35] hover:border-[#12B8A6] transition-colors cursor-pointer text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
        <div className="p-6 space-y-5 max-h-[520px] overflow-y-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#101C35] text-white'
                    : 'bg-[#F4F7FA] border border-slate-200 text-[#1C2738]'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.text}</div>

                {msg.role === 'assistant' && (msg.disclaimer || supportsTts) && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-4 text-[11px] text-slate-500">
                    <span>
                      {msg.source === 'gemini' ? 'Gemini AI · ' : msg.source === 'demo_fallback' ? 'Demo Mode · ' : ''}
                      {msg.disclaimer || 'Sample guidance only'}
                    </span>
                    {supportsTts && (
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.text)}
                        className="inline-flex items-center gap-1 font-semibold text-[#0D8A7C] hover:underline shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Listen</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {msg.recommendedServices && msg.recommendedServices.length > 0 && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl w-full">
                  {msg.recommendedServices.map((srv) => (
                    <div
                      key={srv.id}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono text-[#0D8A7C]">{srv.code}</div>
                        <div className="text-xs font-bold text-[#101C35] truncate">{srv.name}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          navigate(user?.role === 'citizen' ? `/apply/${srv.id}` : '/citizen/login')
                        }
                        className="px-3 py-1.5 rounded-lg bg-[#12B8A6] text-[#101C35] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span>Apply</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="text-xs text-slate-500 font-medium">CiviNexa Assistant is preparing a response...</div>
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-4 border-t border-slate-200 bg-[#F4F7FA] flex items-center gap-2"
        >
          {supportsSpeechRecognition && (
            <button
              type="button"
              onClick={handleToggleVoice}
              title={listening ? 'Stop voice input' : 'Start voice input'}
              aria-label="Voice input"
              className={`p-2.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                listening
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-white text-[#101C35] border-slate-300 hover:bg-slate-50'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              language === 'te'
                ? 'తెలుగు లేదా ఆంగ్లంలో మీ ప్రశ్నను టైప్ చేయండి...'
                : 'Ask about scholarships, required documents, eligibility, or application status...'
            }
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-sm font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
