import type {
  CitizenDocument,
  CitizenProfile,
  DatabaseSchema,
  GovernmentService,
  ServiceRequirement,
} from './types.ts';

export interface SchemeRecommendation {
  service: GovernmentService;
  requirements: ServiceRequirement | null;
  matchScore: number;
  statusLabel: 'Strong Sample Match' | 'Conditional Match' | 'Check Eligibility';
  reasons: string[];
  missingDocuments: string[];
  isSampleRecommendation: true;
  disclaimer: string;
}

export interface CitizenRecommendationInput {
  age?: number;
  annualIncome?: number;
  academicPercentage?: number;
  isStudent?: boolean;
  occupation?: string;
  availableDocTypes?: string[];
}

function deriveAgeFromDob(dobStr?: string): number | undefined {
  if (!dobStr) return undefined;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

export function recommendSchemesForCitizen(params: {
  input: CitizenRecommendationInput;
  profile?: CitizenProfile | null;
  documents?: CitizenDocument[];
  services: GovernmentService[];
  requirements: ServiceRequirement[];
}): SchemeRecommendation[] {
  const { input, profile, documents = [], services, requirements } = params;

  const age = input.age ?? deriveAgeFromDob(profile?.dateOfBirth);
  const annualIncome = input.annualIncome ?? profile?.annualIncome;
  const academicPercentage = input.academicPercentage ?? profile?.academicPercentage;
  const occupation = (input.occupation ?? profile?.occupation ?? '').toLowerCase();
  const isStudent =
    input.isStudent ??
    (occupation.includes('student') || Boolean(profile?.educationLevel?.toLowerCase().includes('undergraduate') || profile?.educationLevel?.toLowerCase().includes('postgraduate')));

  const todayIso = new Date().toISOString().slice(0, 10);
  const ownedDocTypes = new Set<string>(
    input.availableDocTypes ??
      documents.filter((d) => d.expiryDate >= todayIso).map((d) => d.documentType),
  );

  const results: SchemeRecommendation[] = [];

  for (const service of services.filter((s) => s.isActive)) {
    const req = requirements.find((r) => r.serviceId === service.id) || null;
    const rules = req?.eligibilityRules || {};
    let score = 50;
    const reasons: string[] = [];
    let ineligible = false;

    if (typeof rules.maxAnnualIncome === 'number') {
      if (typeof annualIncome === 'number' && annualIncome > 0) {
        if (annualIncome <= rules.maxAnnualIncome) {
          score += 20;
          reasons.push(
            `Household income (₹${annualIncome.toLocaleString('en-IN')}) falls within the ₹${rules.maxAnnualIncome.toLocaleString('en-IN')} sample limit.`,
          );
        } else {
          score -= 30;
          ineligible = true;
          reasons.push(
            `Household income (₹${annualIncome.toLocaleString('en-IN')}) exceeds the ₹${rules.maxAnnualIncome.toLocaleString('en-IN')} sample ceiling.`,
          );
        }
      } else {
        reasons.push(`Requires annual household income ≤ ₹${rules.maxAnnualIncome.toLocaleString('en-IN')}.`);
      }
    }

    if (typeof rules.minAcademicPercentage === 'number') {
      if (typeof academicPercentage === 'number' && academicPercentage > 0) {
        if (academicPercentage >= rules.minAcademicPercentage) {
          score += 15;
          reasons.push(
            `Academic score (${academicPercentage}%) meets the ${rules.minAcademicPercentage}% sample merit requirement.`,
          );
        } else {
          score -= 25;
          ineligible = true;
          reasons.push(
            `Academic score (${academicPercentage}%) is below the ${rules.minAcademicPercentage}% sample requirement.`,
          );
        }
      }
    }

    if (rules.requiresStudentStatus) {
      if (isStudent) {
        score += 15;
        reasons.push('Matches your active student enrollment profile.');
      } else {
        score -= 20;
        ineligible = true;
        reasons.push('Designed for actively enrolled school or university students.');
      }
    }

    if (typeof rules.minAge === 'number' || typeof rules.maxAge === 'number') {
      if (typeof age === 'number') {
        const minOk = typeof rules.minAge !== 'number' || age >= rules.minAge;
        const maxOk = typeof rules.maxAge !== 'number' || age <= rules.maxAge;
        if (minOk && maxOk) {
          score += 10;
          reasons.push(`Age (${age} years) fits the sample age bracket.`);
        } else {
          score -= 25;
          ineligible = true;
          reasons.push(`Age (${age} years) is outside the sample age window (${rules.minAge ?? 0}–${rules.maxAge ?? '100+'}).`);
        }
      }
    }

    if (service.id === 'srv_income_cert' && !ownedDocTypes.has('income_certificate')) {
      score += 20;
      reasons.push('Recommended because an unexpired Household Income Certificate is not yet in your Passport.');
    }

    const missingDocuments: string[] = [];
    for (const d of req?.requiredDocuments || []) {
      if (!ownedDocTypes.has(d.documentType)) {
        missingDocuments.push(d.label);
      }
    }
    if (missingDocuments.length === 0 && (req?.requiredDocuments.length || 0) > 0) {
      score += 10;
      reasons.push('All required documents are already present in your Citizen Passport.');
    } else if (missingDocuments.length > 0) {
      reasons.push(`Needs ${missingDocuments.length} additional document(s): ${missingDocuments.join(', ')}.`);
    }

    const clampedScore = Math.max(5, Math.min(100, score));
    const statusLabel: SchemeRecommendation['statusLabel'] =
      !ineligible && clampedScore >= 75
        ? 'Strong Sample Match'
        : !ineligible
          ? 'Conditional Match'
          : 'Check Eligibility';

    results.push({
      service,
      requirements: req,
      matchScore: clampedScore,
      statusLabel,
      reasons,
      missingDocuments,
      isSampleRecommendation: true,
      disclaimer:
        'Sample recommendation generated from prototype rules only. Official eligibility is determined solely by authorized government officers.',
    });
  }

  return results.sort((a, b) => b.matchScore - a.matchScore);
}

export function computeRealGovernmentAnalytics(db: DatabaseSchema) {
  const apps = db.applications;
  const reports = db.readiness_reports;
  const services = db.government_services;

  // 1. Application status distribution (all applications in DB)
  const stageLabels: Array<{ stage: string; label: string }> = [
    { stage: 'application_created', label: 'Draft / Created' },
    { stage: 'readiness_assessment', label: 'Readiness Checked' },
    { stage: 'submitted', label: 'Submitted (Awaiting Review)' },
    { stage: 'officer_review', label: 'In Officer Review' },
    { stage: 'correction_required', label: 'Correction Required' },
    { stage: 'final_decision_approved', label: 'Approved (Demo)' },
    { stage: 'final_decision_rejected', label: 'Rejected (Demo)' },
  ];

  const statusBreakdown = stageLabels
    .map((s) => ({
      stage: s.stage,
      label: s.label,
      count: apps.filter((a) => a.currentStage === s.stage).length,
    }))
    .filter((item) => item.count > 0 || ['submitted', 'officer_review', 'correction_required', 'final_decision_approved'].includes(item.stage));

  // 2. Pending application statistics
  const pendingStats = {
    totalApplications: apps.length,
    draftOrReadiness: apps.filter((a) =>
      ['application_created', 'documents_checked', 'readiness_assessment'].includes(a.currentStage),
    ).length,
    awaitingOfficerReview: apps.filter((a) => a.currentStage === 'submitted').length,
    activelyInReview: apps.filter((a) => a.currentStage === 'officer_review').length,
    awaitingCitizenCorrection: apps.filter((a) => a.currentStage === 'correction_required').length,
    completedDecisions: apps.filter((a) =>
      ['final_decision_approved', 'final_decision_rejected'].includes(a.currentStage),
    ).length,
    averageReadinessPercent:
      reports.length > 0
        ? Math.round(reports.reduce((acc, r) => acc + r.completenessPercentage, 0) / reports.length)
        : 0,
  };

  // 3. Frequently missing documents (computed strictly from readiness reports & missing core Passport docs)
  const missingDocCounts = new Map<string, number>();
  for (const rep of reports) {
    for (const item of rep.missingItems) {
      missingDocCounts.set(item, (missingDocCounts.get(item) || 0) + 1);
    }
    for (const exp of rep.expiredItems) {
      missingDocCounts.set(exp, (missingDocCounts.get(exp) || 0) + 1);
    }
  }
  // Also count missing required docs across citizens' Passports for active services
  const citizenProfiles = db.citizen_profiles;
  const requiredDocTypes = [
    { type: 'income_certificate', label: 'Official Household Income Certificate' },
    { type: 'educational_certificate', label: 'Educational Certificate / Marksheet' },
    { type: 'identity_card', label: 'Citizen Identity Card (Sample)' },
    { type: 'bank_passbook', label: 'Bank Account Passbook' },
  ];
  for (const cp of citizenProfiles) {
    const docs = db.citizen_documents.filter((d) => d.userId === cp.userId);
    for (const reqDoc of requiredDocTypes) {
      if (!docs.some((d) => d.documentType === reqDoc.type)) {
        missingDocCounts.set(reqDoc.label, (missingDocCounts.get(reqDoc.label) || 0) + 1);
      }
    }
  }

  const frequentlyMissingDocuments = Array.from(missingDocCounts.entries())
    .map(([documentLabel, count]) => ({ documentLabel, count }))
    .sort((a, b) => b.count - a.count);

  // 4. Service demand trends (from real applications in DB)
  const serviceDemandTrends = services.map((srv) => {
    const srvApps = apps.filter((a) => a.serviceId === srv.id);
    return {
      serviceId: srv.id,
      code: srv.code,
      serviceName: srv.name,
      category: srv.category,
      applicationCount: srvApps.length,
      submittedCount: srvApps.filter((a) =>
        ['submitted', 'officer_review', 'correction_required', 'final_decision_approved', 'final_decision_rejected'].includes(
          a.currentStage,
        ),
      ).length,
    };
  }).sort((a, b) => b.applicationCount - a.applicationCount);

  // 5. Monthly application summaries (grouped by YYYY-MM from real createdAt timestamps)
  const monthMap = new Map<
    string,
    { month: string; created: number; submitted: number; completed: number; corrections: number }
  >();
  for (const app of apps) {
    const monthKey = (app.createdAt || '').slice(0, 7) || 'Unknown';
    const current = monthMap.get(monthKey) || {
      month: monthKey,
      created: 0,
      submitted: 0,
      completed: 0,
      corrections: 0,
    };
    current.created += 1;
    if (app.submittedAt) current.submitted += 1;
    if (app.currentStage === 'final_decision_approved' || app.currentStage === 'final_decision_rejected') {
      current.completed += 1;
    }
    if (app.currentStage === 'correction_required') {
      current.corrections += 1;
    }
    monthMap.set(monthKey, current);
  }
  const monthlySummaries = Array.from(monthMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  // 6. Real Citizen Feedback Summary
  const feedbacks = db.citizen_feedback || [];
  const averageRating =
    feedbacks.length > 0
      ? Number((feedbacks.reduce((sum, f) => sum + (f.rating || 0), 0) / feedbacks.length).toFixed(1))
      : 0;

  return {
    generatedAt: new Date().toISOString(),
    dataSourceNote: 'Computed strictly from live prototype database records (no synthetic or invented metrics).',
    pendingStats,
    statusBreakdown,
    frequentlyMissingDocuments,
    serviceDemandTrends,
    monthlySummaries,
    feedbackSummary: {
      totalResponses: feedbacks.length,
      averageRating,
      openIssues: feedbacks.filter((f) => f.feedbackType === 'issue_report' && f.status !== 'reviewed').length,
    },
  };
}
