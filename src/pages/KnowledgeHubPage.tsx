import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, FileText, Search, Send, Volume2 } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { apiRequest, formatDateTime } from '../lib/api';
import type { KnowledgeArticle } from '../types';

interface GroundedAnswerResponse {
  answer: string;
  informationUnavailable: boolean;
  citedSources: Array<{
    id: string;
    title: string;
    referenceCode: string;
    department: string;
  }>;
  source: 'gemini' | 'demo_fallback';
}

const SAMPLE_KB_QUESTIONS = [
  'What is the income limit for the State Merit-cum-Means Scholarship?',
  'Does scanning a document with AI OCR officially verify it?',
  'How do I reschedule or cancel a civic desk appointment?',
  'What is the vehicle registration tax in Goa? (Tests Unavailable Notice)',
];

export function KnowledgeHubPage() {
  const { language, speakText, supportsTts } = useAccessibility();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [categories, setCategories] = useState<string[]>(['All']);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);

  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [answerResult, setAnswerResult] = useState<GroundedAnswerResponse | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      if (selectedCategory !== 'All') qs.set('category', selectedCategory);
      const res = await apiRequest<{ articles: KnowledgeArticle[]; categories: string[] }>(
        `/knowledge?${qs.toString()}`,
      );
      setArticles(res.articles);
      setCategories(res.categories);
    } catch {
      setArticles([]);
    } finally {
      setLoading(false);
    }
  }, [query, selectedCategory]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const handleAsk = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setQuestion(trimmed);
    setAsking(true);
    setAskError('');
    try {
      const res = await apiRequest<GroundedAnswerResponse>('/knowledge/ask', {
        method: 'POST',
        body: { question: trimmed, language },
      });
      setAnswerResult(res);
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Unable to query Knowledge Hub.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0D8A7C]">
          <BookOpen className="w-4 h-4" />
          <span>Government Knowledge Hub · Grounded Service Guidelines &amp; Reference FAQs</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101C35]">
          Search Official Sample Guidelines &amp; Sources
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
          Every AI answer in the Knowledge Hub is strictly grounded in stored documents below and cites exact source reference codes. If information is missing from stored documents, CiviNexa clearly marks it unavailable.
        </p>

        {/* Grounded Q&A Prompt */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk(question);
          }}
          className="pt-2 flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a specific question grounded in stored service circulars..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="px-5 py-2.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>{asking ? 'Searching References...' : 'Ask Knowledge Hub'}</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_KB_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void handleAsk(q)}
              className="px-3 py-1.5 rounded-lg bg-[#F4F7FA] border border-slate-200 text-xs text-[#101C35] hover:border-[#12B8A6] cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>

        {askError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">{askError}</div>
        )}

        {answerResult && (
          <div
            className={`p-5 rounded-xl border space-y-3 ${
              answerResult.informationUnavailable
                ? 'bg-amber-50 border-amber-200'
                : 'bg-[#F4F7FA] border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                {answerResult.informationUnavailable ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-700" />
                    <span className="text-amber-900">Information Unavailable in Stored Knowledge Hub</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#0D8A7C]" />
                    <span className="text-[#0D8A7C]">
                      Grounded Answer ({answerResult.source === 'gemini' ? 'Gemini AI' : 'Stored Reference Match'})
                    </span>
                  </>
                )}
              </div>
              {supportsTts && (
                <button
                  type="button"
                  onClick={() => speakText(answerResult.answer)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D8A7C] hover:underline cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
              )}
            </div>

            <p className="text-sm text-[#101C35] leading-relaxed">{answerResult.answer}</p>

            {answerResult.citedSources.length > 0 && (
              <div className="pt-3 border-t border-slate-200/80 space-y-1.5 text-xs">
                <div className="font-bold text-[#101C35]">Cited Source Documents &amp; References:</div>
                {answerResult.citedSources.map((src) => (
                  <div key={src.id} className="flex flex-wrap items-center gap-x-2 text-slate-600">
                    <span className="font-mono font-bold text-[#0D8A7C]">{src.referenceCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#101C35]">{src.title}</span>
                    <span aria-hidden="true">·</span>
                    <span>{src.department}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Browse & Filter Stored Articles */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative max-w-md w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter guidelines, FAQs, or circular codes..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat ? 'bg-[#101C35] text-white' : 'text-slate-600 hover:text-[#101C35]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-48 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        ) : articles.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            No stored guidelines match your search filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {articles.map((art) => (
              <article key={art.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                    <span className="font-mono font-bold text-[#0D8A7C]">{art.sourceReferenceCode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{art.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Updated {formatDateTime(art.lastUpdatedAt)}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#101C35]">{art.title}</h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600">{art.summary}</p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="font-bold text-[#101C35]">Key Service Guidelines</div>
                  <ul className="space-y-1 text-slate-700">
                    {art.guidelines.map((g) => (
                      <li key={g}>• {g}</li>
                    ))}
                  </ul>
                </div>

                {art.faqs.length > 0 && (
                  <div className="space-y-2 pt-3 border-t border-slate-100 text-xs">
                    <div className="font-bold text-[#101C35]">Frequently Asked Questions</div>
                    {art.faqs.map((faq) => (
                      <div key={faq.question} className="p-3 rounded-lg bg-[#F4F7FA]">
                        <div className="font-semibold text-[#101C35]">Q: {faq.question}</div>
                        <div className="text-slate-600 mt-1">{faq.answer}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
                  <FileText className="w-3.5 h-3.5 text-[#0D8A7C] shrink-0" />
                  <span>
                    Source: <strong className="text-[#101C35]">{art.sourceDocumentTitle}</strong> ({art.department})
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
