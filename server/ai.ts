import { GoogleGenAI, Type } from '@google/genai';
import type {
  GovernmentService,
  KnowledgeArticle,
  ReadinessReport,
  ServiceRequirement,
} from './types.ts';

let aiClient: GoogleGenAI | null = null;

function hasConfiguredGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

export interface AssistantReplyResult {
  reply: string;
  source: 'gemini' | 'demo_fallback';
  recommendedServiceIds: string[];
  disclaimer: string;
}

function buildFallbackAssistantReply(params: {
  message: string;
  language: 'en' | 'te';
  services: GovernmentService[];
  requirements: ServiceRequirement[];
  latestReadiness?: ReadinessReport | null;
}): AssistantReplyResult {
  const q = params.message.toLowerCase();
  const isTelugu = params.language === 'te';

  const matchedServices = params.services.filter(
    (s) =>
      s.isActive &&
      (q.includes('scholarship') ||
        q.includes('మెరిట్') ||
        q.includes('ఉపకార') ||
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)),
  );
  const scholarship = params.services.find((s) => s.id === 'srv_scholarship') ?? params.services[0];
  const schReq = params.requirements.find((r) => r.serviceId === scholarship?.id);

  if (q.includes('incomplete') || q.includes('ready') || q.includes('missing') || q.includes('అసంపూర్తి')) {
    if (params.latestReadiness) {
      const missingText =
        params.latestReadiness.missingItems.length > 0
          ? params.latestReadiness.missingItems.join(', ')
          : 'None';
      const reply = isTelugu
        ? `[డెమో మోడ్ ప్రతిస్పందన] మీ తాజా దరఖాస్తు సంసిద్ధత స్కోరు ${params.latestReadiness.completenessPercentage}%. లోపించిన అంశాలు: ${missingText}. దయచేసి Citizen Passport లో అవసరమైన పత్రాన్ని అప్‌లోడ్ చేసి మళ్లీ తనిఖీ చేయండి.`
        : `[Demo Mode Response] Your latest Readiness Report shows ${params.latestReadiness.completenessPercentage}% completeness. Missing items: ${missingText}. Upload the missing document in your Citizen Passport or directly in the Readiness checklist, then click Re-run Readiness Check.`;
      return {
        reply,
        source: 'demo_fallback',
        recommendedServiceIds: scholarship ? [scholarship.id] : [],
        disclaimer: 'Demo Mode response grounded on sample deterministic rules (no live AI API key configured).',
      };
    }
  }

  if (q.includes('track') || q.includes('status') || q.includes('ట్రాక్') || q.includes('స్థితి')) {
    const reply = isTelugu
      ? `[డెమో మోడ్ ప్రతిస్పందన] మీ దరఖాస్తు స్థితిని "Application Journey Tracker" పేజీలో మీ ప్రత్యేక ట్రాకింగ్ ఐడీ (ఉదా. CNX-2026-1042) ఉపయోగించి చూడవచ్చు.`
      : `[Demo Mode Response] You can track any submitted application on the Application Journey Tracker page using your unique tracking ID (for example, CNX-2026-1042). Every stage from Application Created to Officer Review and Final Decision Recorded appears in real time.`;
    return {
      reply,
      source: 'demo_fallback',
      recommendedServiceIds: [],
      disclaimer: 'Demo Mode response grounded on sample application workflow.',
    };
  }

  const docList = schReq
    ? schReq.requiredDocuments.map((d) => d.label).join(', ')
    : 'Citizen Identity Card, Educational Certificate, Household Income Certificate, Bank Passbook';

  const reply = isTelugu
    ? `[డెమో మోడ్ ప్రతిస్పందన] "${scholarship?.name}" (నమూనా పథకం) కోసం అర్హత నియమాలు: విద్యార్థి అయి ఉండాలి, కనీసం 75% మార్కులు మరియు కుటుంబ వార్షిక ఆదాయం ₹2,50,000 లోపు ఉండాలి. అవసరమైన పత్రాలు: ${docList}. మీ Citizen Passport సమాచారాన్ని సమ్మతితో తిరిగి ఉపయోగించి సులభంగా దరఖాస్తు చేసుకోవచ్చు.`
    : `[Demo Mode Response] For the "${scholarship?.name}" (Sample Scheme), sample eligibility rules require active student enrollment, at least 75% academic score, and annual household income ≤ ₹2,50,000. Required documents: ${docList}. You can reuse your saved Citizen Passport details with consent, run the Readiness Engine to check for missing items, and submit once 100% ready.`;

  return {
    reply,
    source: 'demo_fallback',
    recommendedServiceIds:
      matchedServices.length > 0
        ? matchedServices.slice(0, 3).map((s) => s.id)
        : scholarship
          ? [scholarship.id]
          : [],
    disclaimer: 'Demo Mode response grounded on sample prototype rules. No official government eligibility guaranteed.',
  };
}

export async function generateAssistantReply(params: {
  message: string;
  language: 'en' | 'te';
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  services: GovernmentService[];
  requirements: ServiceRequirement[];
  citizenSummary?: string;
  latestReadiness?: ReadinessReport | null;
}): Promise<AssistantReplyResult> {
  if (!hasConfiguredGeminiKey()) {
    return buildFallbackAssistantReply(params);
  }

  const ai = getAiClient();
  const catalogContext = params.services
    .filter((s) => s.isActive)
    .map((s) => {
      const req = params.requirements.find((r) => r.serviceId === s.id);
      const docs = req ? req.requiredDocuments.map((d) => `${d.label} (${d.reason})`).join('; ') : 'Standard ID';
      return `- [${s.id}] ${s.name} (${s.category}): ${s.eligibilitySummary} | Required Docs: ${docs}`;
    })
    .join('\n');

  const readinessContext = params.latestReadiness
    ? `Latest Readiness Report (${params.latestReadiness.completenessPercentage}%): ${params.latestReadiness.headline}. Missing: ${params.latestReadiness.missingItems.join(', ') || 'None'}. Expired: ${params.latestReadiness.expiredItems.join(', ') || 'None'}.`
    : 'No active readiness report yet.';

  const languageInstruction =
    params.language === 'te'
      ? 'Respond clearly in natural Telugu (తెలుగు) using simple civic terminology. You may include key English form field names in brackets where helpful.'
      : 'Respond clearly in simple, helpful English.';

  const systemInstruction = `You are CiviNexa Assistant, a responsible AI guide for the CiviNexa AI prototype platform.
Rules:
1. ${languageInstruction}
2. Ground all answers strictly on the sample services and deterministic rules provided below. Never invent government policies, approval dates, or guaranteed outcomes.
3. Explicitly note when referencing sample/prototype rules, and remind citizens that final decisions rest with human government officers.
4. Keep answers concise, structured, and easy to act on.

Sample Services Catalog:
${catalogContext}

Citizen Context (Consent-scoped summary):
${params.citizenSummary || 'Guest citizen browsing public services.'}
${readinessContext}`;

  const conversationContents = [
    ...params.history.slice(-6).map((h) => `${h.role === 'user' ? 'Citizen' : 'CiviNexa Assistant'}: ${h.text}`),
    `Citizen: ${params.message}`,
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: conversationContents,
    config: {
      systemInstruction,
    },
  });

  const replyText = (response.text ?? '').trim();
  if (!replyText) {
    throw new Error('Gemini returned an empty response.');
  }

  const lower = `${params.message} ${replyText}`.toLowerCase();
  const recommendedServiceIds = params.services
    .filter(
      (s) =>
        s.isActive &&
        (lower.includes(s.name.toLowerCase()) ||
          lower.includes(s.category.toLowerCase()) ||
          (lower.includes('scholarship') && s.id === 'srv_scholarship')),
    )
    .slice(0, 3)
    .map((s) => s.id);

  return {
    reply: replyText,
    source: 'gemini',
    recommendedServiceIds,
    disclaimer: 'AI explanation grounded on sample service catalog. Final review and decisions remain with human officers.',
  };
}

export async function generateOfficerReadinessBrief(params: {
  serviceName: string;
  applicantName: string;
  readiness: ReadinessReport;
}): Promise<{ summary: string; source: 'gemini' | 'demo_fallback' }> {
  const fallbackText = `Deterministic Readiness Score: ${params.readiness.completenessPercentage}% (${params.readiness.isReady ? 'Ready for Human Review' : 'Corrections Needed'}). Missing: ${params.readiness.missingItems.join(', ') || 'None'}. Expired: ${params.readiness.expiredItems.join(', ') || 'None'}. Inconsistencies: ${params.readiness.inconsistencies.join(', ') || 'None'}. Final determination remains with the reviewing officer.`;

  if (!hasConfiguredGeminiKey()) {
    return { summary: `[Demo Summary] ${fallbackText}`, source: 'demo_fallback' };
  }

  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Summarize this application readiness check in 2-3 crisp sentences for a reviewing government officer. Do not recommend approval or rejection—only summarize factual readiness findings.
Service: ${params.serviceName}
Applicant: ${params.applicantName}
Completeness: ${params.readiness.completenessPercentage}%
Checks: ${params.readiness.checks.map((c) => `${c.label}: ${c.status} (${c.reason})`).join(' | ')}`,
      config: {
        systemInstruction:
          'You write concise, objective administrative readiness briefs for human government officers. Never make approval or rejection decisions.',
      },
    });
    const text = (response.text ?? '').trim();
    return {
      summary: text || fallbackText,
      source: text ? 'gemini' : 'demo_fallback',
    };
  } catch {
    return { summary: `[Demo Summary] ${fallbackText}`, source: 'demo_fallback' };
  }
}

export interface DocumentOcrResult {
  extractedText: string;
  extractedFields: {
    suggestedTitle: string;
    holderName: string;
    documentNumber: string;
    issuedDate: string;
    expiryDate: string;
    issuingAuthority: string;
    numericHighlight: string;
  };
  missingOrUnreadable: string[];
  source: 'gemini_ocr' | 'text_parser' | 'demo_ocr_fallback';
  verificationNotice: string;
}

export async function extractDocumentWithOcr(params: {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  expectedDocType: string;
}): Promise<DocumentOcrResult> {
  const { buffer, mimeType, fileName, expectedDocType } = params;

  if (buffer.length === 0) {
    throw new Error('Uploaded file is empty and cannot be scanned.');
  }

  // Direct plain-text parsing when user uploads a .txt sample document
  if (mimeType === 'text/plain') {
    const rawText = buffer.toString('utf8').trim();
    if (!rawText) {
      throw new Error('The uploaded text file contains no readable characters.');
    }
    const nameMatch = rawText.match(/(?:name|holder|applicant)\s*[:\-]\s*([^\n\r]+)/i);
    const numMatch = rawText.match(/(?:number|ref|id|certificate\s*no)\s*[:\-]\s*([^\n\r]+)/i);
    const expMatch = rawText.match(/(?:expiry|valid\s*until|expires)\s*[:\-]\s*(\d{4}-\d{2}-\d{2})/i);
    const issMatch = rawText.match(/(?:issued|issue\s*date)\s*[:\-]\s*(\d{4}-\d{2}-\d{2})/i);
    const missing: string[] = [];
    if (!nameMatch) missing.push('Holder Name');
    if (!numMatch) missing.push('Document Reference Number');
    if (!expMatch) missing.push('Expiry Date (YYYY-MM-DD)');

    return {
      extractedText: rawText.slice(0, 2000),
      extractedFields: {
        suggestedTitle: `${expectedDocType.replace(/_/g, ' ')} (${fileName})`,
        holderName: nameMatch?.[1]?.trim() || '',
        documentNumber: numMatch?.[1]?.trim() || '',
        issuedDate: issMatch?.[1]?.trim() || '',
        expiryDate: expMatch?.[1]?.trim() || '',
        issuingAuthority: 'Text Document Extract',
        numericHighlight: '',
      },
      missingOrUnreadable: missing,
      source: 'text_parser',
      verificationNotice:
        'OCR/Text extraction only assists data entry. It does NOT mean the document is officially verified by a government authority.',
    };
  }

  if (!hasConfiguredGeminiKey()) {
    return {
      extractedText: `[Demo OCR Fallback] Scanned "${fileName}" (${mimeType}, ${Math.round(buffer.length / 1024)} KB). Live Gemini multimodal OCR requires a configured GEMINI_API_KEY; please confirm or complete the extracted fields below before saving.`,
      extractedFields: {
        suggestedTitle: `Scanned ${expectedDocType.replace(/_/g, ' ')} (Unverified OCR)`,
        holderName: '',
        documentNumber: '',
        issuedDate: new Date().toISOString().slice(0, 10),
        expiryDate: '',
        issuingAuthority: 'Pending Citizen Confirmation',
        numericHighlight: '',
      },
      missingOrUnreadable: [
        'Holder Name (requires manual entry in Demo Mode)',
        'Document Number (requires manual entry in Demo Mode)',
        'Expiry Date (requires manual confirmation)',
      ],
      source: 'demo_ocr_fallback',
      verificationNotice:
        'OCR extraction is unverified. Never treat OCR output alone as official government verification.',
    };
  }

  const ai = getAiClient();
  const base64Data = buffer.toString('base64');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        {
          text: `Perform OCR on this uploaded civic document (expected type: ${expectedDocType}, filename: ${fileName}).
Extract all visible text verbatim into extractedText, populate extractedFields accurately from ONLY what is visibly present in the document (leave any absent field as an empty string ""), and list any missing, blurred, cropped, or unreadable fields in missingOrUnreadable. Format dates as YYYY-MM-DD when visible.`,
        },
      ],
    },
    config: {
      systemInstruction:
        'You are an accurate document OCR extractor for a citizen service portal. Never invent or guess missing dates, numbers, or names. If a document is illegible or missing fields, explicitly list them in missingOrUnreadable.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedText: { type: Type.STRING },
          holderName: { type: Type.STRING },
          documentNumber: { type: Type.STRING },
          issuedDate: { type: Type.STRING },
          expiryDate: { type: Type.STRING },
          issuingAuthority: { type: Type.STRING },
          numericHighlight: { type: Type.STRING },
          suggestedTitle: { type: Type.STRING },
          missingOrUnreadable: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      },
    },
  });

  const rawJson = (response.text ?? '{}').trim();
  let parsed: {
    extractedText?: string;
    holderName?: string;
    documentNumber?: string;
    issuedDate?: string;
    expiryDate?: string;
    issuingAuthority?: string;
    numericHighlight?: string;
    suggestedTitle?: string;
    missingOrUnreadable?: string[];
  };

  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Document OCR completed but returned malformed extraction output. Please re-upload a clearer image or PDF.');
  }

  if (!parsed.extractedText || parsed.extractedText.trim().length < 5) {
    throw new Error('No readable text could be extracted from this file. Please upload a clearer scan.');
  }

  return {
    extractedText: parsed.extractedText.trim(),
    extractedFields: {
      suggestedTitle: parsed.suggestedTitle?.trim() || `${expectedDocType.replace(/_/g, ' ')} (OCR Scan)`,
      holderName: parsed.holderName?.trim() || '',
      documentNumber: parsed.documentNumber?.trim() || '',
      issuedDate: parsed.issuedDate?.trim() || '',
      expiryDate: parsed.expiryDate?.trim() || '',
      issuingAuthority: parsed.issuingAuthority?.trim() || '',
      numericHighlight: parsed.numericHighlight?.trim() || '',
    },
    missingOrUnreadable: Array.isArray(parsed.missingOrUnreadable) ? parsed.missingOrUnreadable : [],
    source: 'gemini_ocr',
    verificationNotice:
      'Extracted via Gemini AI OCR for citizen confirmation only. OCR extraction does NOT constitute official government verification.',
  };
}

export interface GrievanceAnalysisResult {
  category: string;
  routedDepartment: string;
  priority: 'Standard' | 'Urgent';
  aiSummary: string;
  citizenAck: string;
  source: 'gemini' | 'demo_fallback';
}

const DEPARTMENT_OPTIONS = [
  'Directorate of Higher Education & Student Welfare (Sample)',
  'District Revenue & Civic Certificates Unit (Sample)',
  'Urban Student Mobility Authority (Sample)',
  'Department of Labour & Employment Guidance (Sample)',
  'Social Welfare & Citizen Support Cell (Sample)',
  'Citizen Redressal & Desk Coordination Cell (Sample)',
];

function fallbackAnalyzeGrievance(params: {
  subject: string;
  description: string;
  language: 'en' | 'te';
}): GrievanceAnalysisResult {
  const combined = `${params.subject} ${params.description}`.toLowerCase();
  let category = 'General Civic Administration';
  let routedDepartment = 'Citizen Redressal & Desk Coordination Cell (Sample)';

  if (
    combined.includes('scholarship') ||
    combined.includes('college') ||
    combined.includes('ఉపకార') ||
    combined.includes('విద్య')
  ) {
    category = 'Scholarship & Education';
    routedDepartment = 'Directorate of Higher Education & Student Welfare (Sample)';
  } else if (
    combined.includes('income') ||
    combined.includes('certificate') ||
    combined.includes('ward') ||
    combined.includes('ఆదాయ') ||
    combined.includes('ధృవీకరణ')
  ) {
    category = 'Certificates & Revenue';
    routedDepartment = 'District Revenue & Civic Certificates Unit (Sample)';
  } else if (
    combined.includes('metro') ||
    combined.includes('transit') ||
    combined.includes('bus') ||
    combined.includes('pass') ||
    combined.includes('మెట్రో')
  ) {
    category = 'Transit & Student Passes';
    routedDepartment = 'Urban Student Mobility Authority (Sample)';
  } else if (combined.includes('job') || combined.includes('employment') || combined.includes('ఉద్యోగ')) {
    category = 'Employment & Skills';
    routedDepartment = 'Department of Labour & Employment Guidance (Sample)';
  } else if (combined.includes('welfare') || combined.includes('pension') || combined.includes('సంక్షేమ')) {
    category = 'Welfare & Subsidies';
    routedDepartment = 'Social Welfare & Citizen Support Cell (Sample)';
  }

  const urgent =
    combined.includes('urgent') ||
    combined.includes('deadline') ||
    combined.includes('delay') ||
    combined.includes('అత్యవసర') ||
    combined.includes('ఆలస్యం');

  const summarySnippet = params.description.trim().slice(0, 180);
  const aiSummary = `[Demo Triage] ${params.subject.trim()} — Categorized under ${category} based on submitted details (${summarySnippet}${params.description.length > 180 ? '...' : ''}).`;
  const citizenAck =
    params.language === 'te'
      ? `మీ ఫిర్యాదు "${category}" విభాగంలో నమోదైంది మరియు "${routedDepartment}"కు పంపబడింది.`
      : `Your grievance has been categorized under "${category}" and routed to ${routedDepartment}.`;

  return {
    category,
    routedDepartment,
    priority: urgent ? 'Urgent' : 'Standard',
    aiSummary,
    citizenAck,
    source: 'demo_fallback',
  };
}

export async function analyzeAndCategorizeGrievance(params: {
  subject: string;
  description: string;
  language: 'en' | 'te';
}): Promise<GrievanceAnalysisResult> {
  if (!hasConfiguredGeminiKey()) {
    return fallbackAnalyzeGrievance(params);
  }

  try {
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this citizen grievance written in ${params.language === 'te' ? 'Telugu (తెలుగు)' : 'English'}:
Subject: ${params.subject}
Description: ${params.description}

Choose the single closest routedDepartment from this exact list:
${DEPARTMENT_OPTIONS.map((d) => `- ${d}`).join('\n')}`,
      config: {
        systemInstruction:
          'You categorize and summarize multilingual citizen grievances for human officer triage. Write aiSummary in clear concise English (max 2 sentences). Write citizenAck in the citizen language (' +
          (params.language === 'te' ? 'Telugu' : 'English') +
          '). Never promise compensation or official policy outcomes.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            routedDepartment: { type: Type.STRING },
            priority: { type: Type.STRING },
            aiSummary: { type: Type.STRING },
            citizenAck: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as Partial<GrievanceAnalysisResult>;
    const matchedDept =
      DEPARTMENT_OPTIONS.find((d) => d === parsed.routedDepartment) ||
      fallbackAnalyzeGrievance(params).routedDepartment;

    return {
      category: parsed.category?.trim() || 'General Civic Administration',
      routedDepartment: matchedDept,
      priority: parsed.priority === 'Urgent' ? 'Urgent' : 'Standard',
      aiSummary: parsed.aiSummary?.trim() || fallbackAnalyzeGrievance(params).aiSummary,
      citizenAck: parsed.citizenAck?.trim() || fallbackAnalyzeGrievance(params).citizenAck,
      source: 'gemini',
    };
  } catch {
    return fallbackAnalyzeGrievance(params);
  }
}

export interface KnowledgeHubAnswerResult {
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

function findMatchingKnowledgeArticles(
  question: string,
  articles: KnowledgeArticle[],
): KnowledgeArticle[] {
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\u0c00-\u0c7f\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const scored = articles
    .map((art) => {
      const hay = `${art.title} ${art.summary} ${art.category} ${art.guidelines.join(' ')} ${art.faqs.map((f) => `${f.question} ${f.answer}`).join(' ')}`.toLowerCase();
      let hits = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) hits += 1;
      }
      return { art, hits };
    })
    .filter((item) => item.hits > 0)
    .sort((a, b) => b.hits - a.hits);

  return scored.slice(0, 3).map((s) => s.art);
}

export async function answerKnowledgeHubQuery(params: {
  question: string;
  language: 'en' | 'te';
  articles: KnowledgeArticle[];
  services: GovernmentService[];
}): Promise<KnowledgeHubAnswerResult> {
  const matched = findMatchingKnowledgeArticles(params.question, params.articles);

  if (matched.length === 0) {
    const unavailableMsg =
      params.language === 'te'
        ? 'క్షమించండి, మీరు అడిగిన సమాచారం ప్రస్తుతం నిల్వ చేసిన Government Knowledge Hub పత్రాలలో అందుబాటులో లేదు. దయచేసి సంబంధిత శాఖ కార్యాలయాన్ని సంప్రదించండి లేదా పైన ఉన్న అందుబాటులో ఉన్న మార్గదర్శకాలను శోధించండి.'
        : 'Information unavailable in stored records: None of the documents or FAQs currently stored in the Government Knowledge Hub contain verified sample guidance for this specific topic. CiviNexa AI will not guess or invent policies outside stored references.';
    return {
      answer: unavailableMsg,
      informationUnavailable: true,
      citedSources: [],
      source: 'demo_fallback',
    };
  }

  if (!hasConfiguredGeminiKey()) {
    const top = matched[0];
    const faqHint = top.faqs[0] ? ` Key FAQ: ${top.faqs[0].answer}` : '';
    const answer =
      params.language === 'te'
        ? `[Knowledge Hub డెమో సమాధానం] "${top.title}" (${top.sourceReferenceCode}) ప్రకారం: ${top.guidelines[0] || top.summary}${faqHint}`
        : `[Knowledge Hub Reference] According to "${top.title}" (${top.sourceReferenceCode}): ${top.guidelines.slice(0, 2).join(' ')}${faqHint}`;

    return {
      answer,
      informationUnavailable: false,
      citedSources: matched.map((m) => ({
        id: m.id,
        title: m.title,
        referenceCode: m.sourceReferenceCode,
        department: m.department,
      })),
      source: 'demo_fallback',
    };
  }

  try {
    const ai = getAiClient();
    const corpus = matched
      .map(
        (m) => `[Source ID: ${m.id} | Ref: ${m.sourceReferenceCode} | Title: ${m.title} | Dept: ${m.department}]
Summary: ${m.summary}
Guidelines: ${m.guidelines.join(' | ')}
FAQs: ${m.faqs.map((f) => `Q: ${f.question} A: ${f.answer}`).join(' | ')}`,
      )
      .join('\n\n');

    const serviceNotes = params.services
      .filter((s) => matched.some((m) => m.serviceId === s.id))
      .map((s) => `${s.name} (${s.code}): ${s.eligibilitySummary} | ${s.estimatedProcessingInfo}`)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Citizen Question (${params.language === 'te' ? 'Respond in Telugu (తెలుగు)' : 'Respond in English'}): ${params.question}

Stored Knowledge Hub Documents:
${corpus}
${serviceNotes ? `\nLinked Sample Service Records:\n${serviceNotes}` : ''}`,
      config: {
        systemInstruction:
          'You answer citizen questions strictly and exclusively from the Stored Knowledge Hub Documents provided. If the specific answer, amount, rule, or topic asked by the user is NOT explicitly covered in the provided documents, you MUST set informationUnavailable=true and clearly inform the user that this information is unavailable in the stored Knowledge Hub. Cite exact reference codes (e.g. DEMO-GO-2026-EDU-04) when answering.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            answer: { type: Type.STRING },
            informationUnavailable: { type: Type.BOOLEAN },
            citedIds: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      answer?: string;
      informationUnavailable?: boolean;
      citedIds?: string[];
    };

    const isUnavailable = Boolean(parsed.informationUnavailable);
    const citedArticles = isUnavailable
      ? []
      : matched.filter((m) => !parsed.citedIds?.length || parsed.citedIds.includes(m.id));

    return {
      answer:
        parsed.answer?.trim() ||
        'Information unavailable in stored Knowledge Hub references for this specific query.',
      informationUnavailable: isUnavailable,
      citedSources: citedArticles.map((m) => ({
        id: m.id,
        title: m.title,
        referenceCode: m.sourceReferenceCode,
        department: m.department,
      })),
      source: 'gemini',
    };
  } catch {
    const top = matched[0];
    return {
      answer: `According to "${top.title}" (${top.sourceReferenceCode}): ${top.guidelines[0] || top.summary}`,
      informationUnavailable: false,
      citedSources: [
        {
          id: top.id,
          title: top.title,
          referenceCode: top.sourceReferenceCode,
          department: top.department,
        },
      ],
      source: 'demo_fallback',
    };
  }
}
