import crypto from 'crypto';
import type {
  ApplicationRecord,
  CitizenDocument,
  CitizenProfile,
  ConsentRecord,
  GovernmentService,
  ReadinessCheckItem,
  ReadinessReport,
  ServiceRequirement,
} from './types.ts';

const FIELD_METADATA: Record<string, { label: string; reason: string; step: string }> = {
  fullName: {
    label: 'Full Legal Name',
    reason: 'Required to verify applicant identity across supporting documents.',
    step: 'Enter your full name in your Citizen Passport personal details.',
  },
  dateOfBirth: {
    label: 'Date of Birth',
    reason: 'Used by sample eligibility rules to verify age brackets.',
    step: 'Add your date of birth in your Citizen Passport profile.',
  },
  phone: {
    label: 'Contact Phone Number',
    reason: 'Required to send status alerts and correction notices.',
    step: 'Add an active 10-digit phone number in your Citizen Passport.',
  },
  addressLine: {
    label: 'Residential Street Address',
    reason: 'Confirms regional jurisdiction for state or municipal schemes.',
    step: 'Complete your residential address in your Citizen Passport.',
  },
  district: {
    label: 'District',
    reason: 'Used to route the application to the regional review office.',
    step: 'Select or enter your district in your Citizen Passport.',
  },
  educationLevel: {
    label: 'Current Education Level',
    reason: 'Determines qualification for student scholarships and transit passes.',
    step: 'Specify your current education level in your Citizen Passport.',
  },
  institutionName: {
    label: 'School / University Name',
    reason: 'Required to validate active enrollment for student services.',
    step: 'Enter your institution name in your Citizen Passport.',
  },
  academicPercentage: {
    label: 'Academic Score / Percentage',
    reason: 'Checked against merit threshold rules for scholarship eligibility.',
    step: 'Enter your latest verified academic percentage in your Citizen Passport.',
  },
  annualIncome: {
    label: 'Annual Family Income',
    reason: 'Evaluated against means-tested income ceilings in sample welfare rules.',
    step: 'Provide your annual household income in your Citizen Passport.',
  },
  bankAccountLast4: {
    label: 'Bank Account Details',
    reason: 'Required for direct benefit transfer in scholarship and subsidy schemes.',
    step: 'Add your bank name and account reference in your Citizen Passport.',
  },
  bankIfsc: {
    label: 'Bank IFSC / Branch Routing Code',
    reason: 'Ensures accurate bank routing during disbursement workflows.',
    step: 'Enter your bank branch IFSC code in your Citizen Passport.',
  },
  occupation: {
    label: 'Occupation / Employment Status',
    reason: 'Used to match employment, artisan, or student service eligibility.',
    step: 'Update your occupation details in your Citizen Passport.',
  },
};

function calculateAge(dobStr: string): number | null {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age--;
  }
  return age;
}

export function computeProfileCompleteness(profile: CitizenProfile, documents: CitizenDocument[]): number {
  const coreFields: Array<keyof CitizenProfile> = [
    'fullName',
    'dateOfBirth',
    'phone',
    'addressLine',
    'district',
    'state',
    'educationLevel',
    'institutionName',
    'occupation',
    'bankName',
    'bankAccountLast4',
    'bankIfsc',
  ];
  let filled = 0;
  for (const field of coreFields) {
    const val = profile[field];
    if (typeof val === 'string' && val.trim().length > 0) filled++;
  }
  if (profile.annualIncome > 0) filled++;
  if (profile.academicPercentage > 0) filled++;

  const hasIdDoc = documents.some((d) => d.documentType === 'identity_card' && d.verificationStatus !== 'expired');
  const hasEduOrIncome = documents.some(
    (d) => (d.documentType === 'educational_certificate' || d.documentType === 'income_certificate') && d.verificationStatus !== 'expired',
  );
  const totalSlots = coreFields.length + 4;
  const score = filled + (hasIdDoc ? 1 : 0) + (hasEduOrIncome ? 1 : 0);
  return Math.min(100, Math.round((score / totalSlots) * 100));
}

export function evaluateApplicationReadiness(params: {
  application: ApplicationRecord;
  profile: CitizenProfile;
  documents: CitizenDocument[];
  service: GovernmentService;
  requirements: ServiceRequirement;
  activeConsent?: ConsentRecord;
}): ReadinessReport {
  const { application, profile, documents, service, requirements, activeConsent } = params;
  const checks: ReadinessCheckItem[] = [];
  const missingItems: string[] = [];
  const expiredItems: string[] = [];
  const inconsistencies: string[] = [];
  const eligibilityIssues: string[] = [];
  const correctionChecklist: ReadinessReport['correctionChecklist'] = [];

  // 1. Consent Check
  if (!activeConsent || !activeConsent.granted || activeConsent.revokedAt) {
    checks.push({
      id: 'chk_consent',
      category: 'consent',
      label: 'Citizen Passport Reuse Consent',
      status: 'missing',
      reason: 'CiviNexa AI requires explicit citizen consent before reusing saved profile and document records for a service.',
      nextStep: 'Review and authorize data-sharing consent for this application.',
    });
    missingItems.push('Citizen Passport Reuse Consent');
    correctionChecklist.push({
      stepNumber: correctionChecklist.length + 1,
      title: 'Authorize Citizen Passport consent',
      reason: 'Data minimization requires explicit permission to share your saved profile fields with the reviewing office.',
      actionType: 'grant_consent',
      targetFieldOrDoc: 'consent',
      suggestedStep: 'Confirm the consent toggle on your application form.',
    });
  } else {
    checks.push({
      id: 'chk_consent',
      category: 'consent',
      label: 'Citizen Passport Reuse Consent',
      status: 'passed',
      reason: `Consent recorded on ${new Date(activeConsent.grantedAt).toLocaleDateString()} for ${service.name}.`,
    });
  }

  // 2. Mandatory Profile Fields
  for (const fieldKey of requirements.mandatoryProfileFields) {
    const meta = FIELD_METADATA[fieldKey] || {
      label: fieldKey,
      reason: `Required field for ${service.name}.`,
      step: `Complete ${fieldKey} in your Citizen Passport.`,
    };
    const rawValue = (profile as unknown as Record<string, unknown>)[fieldKey];
    const isPresent =
      typeof rawValue === 'number'
        ? rawValue > 0
        : typeof rawValue === 'string'
          ? rawValue.trim().length > 0
          : Boolean(rawValue);

    if (!isPresent) {
      checks.push({
        id: `chk_field_${fieldKey}`,
        category: 'profile_field',
        label: meta.label,
        status: 'missing',
        reason: meta.reason,
        nextStep: meta.step,
      });
      missingItems.push(meta.label);
      correctionChecklist.push({
        stepNumber: correctionChecklist.length + 1,
        title: `Complete ${meta.label}`,
        reason: meta.reason,
        actionType: 'update_passport',
        targetFieldOrDoc: fieldKey,
        suggestedStep: meta.step,
      });
    } else {
      checks.push({
        id: `chk_field_${fieldKey}`,
        category: 'profile_field',
        label: meta.label,
        status: 'passed',
        reason: meta.reason,
      });
    }
  }

  // 3. Required Documents & Expiry Check
  const todayIso = new Date().toISOString().slice(0, 10);
  for (const reqDoc of requirements.requiredDocuments) {
    const matchingDocs = documents.filter((d) => d.documentType === reqDoc.documentType);
    if (matchingDocs.length === 0) {
      checks.push({
        id: `chk_doc_${reqDoc.documentType}`,
        category: 'document',
        label: reqDoc.label,
        status: 'missing',
        reason: reqDoc.reason,
        nextStep: `Upload your ${reqDoc.label} in your Citizen Passport or attach it below.`,
      });
      missingItems.push(reqDoc.label);
      correctionChecklist.push({
        stepNumber: correctionChecklist.length + 1,
        title: `Upload ${reqDoc.label}`,
        reason: reqDoc.reason,
        actionType: 'upload_document',
        targetFieldOrDoc: reqDoc.documentType,
        suggestedStep: `Upload a valid ${reqDoc.label} (PDF, JPG, or PNG) in Citizen Passport or directly here.`,
      });
      continue;
    }

    // Prefer unexpired doc if multiple exist
    const validDoc = matchingDocs.find((d) => !reqDoc.mustBeUnexpired || d.expiryDate >= todayIso);
    if (!validDoc) {
      const latestDoc = matchingDocs[0];
      checks.push({
        id: `chk_doc_${reqDoc.documentType}`,
        category: 'document',
        label: reqDoc.label,
        status: 'expired',
        reason: `${reqDoc.label} expired on ${latestDoc.expiryDate}. ${reqDoc.reason}`,
        nextStep: `Upload a renewed ${reqDoc.label} with a current validity date.`,
      });
      expiredItems.push(`${reqDoc.label} (expired ${latestDoc.expiryDate})`);
      correctionChecklist.push({
        stepNumber: correctionChecklist.length + 1,
        title: `Renew expired ${reqDoc.label}`,
        reason: `Your saved ${reqDoc.label} expired on ${latestDoc.expiryDate}.`,
        actionType: 'upload_document',
        targetFieldOrDoc: reqDoc.documentType,
        suggestedStep: `Upload an updated ${reqDoc.label} with an expiry date after today.`,
      });
    } else {
      const statusText =
        validDoc.verificationStatus === 'ocr_extracted_unverified'
          ? 'Citizen-Confirmed OCR Extract (Unverified — Official Check Pending)'
          : `Verified (Simulated) via ${validDoc.verificationSource}`;
      checks.push({
        id: `chk_doc_${reqDoc.documentType}`,
        category: 'document',
        label: reqDoc.label,
        status: 'passed',
        reason: `${statusText}; valid until ${validDoc.expiryDate}.`,
      });
    }
  }

  // 4. Deterministic Eligibility Rules
  const rules = requirements.eligibilityRules;
  if (typeof rules.maxAnnualIncome === 'number') {
    const incomeToCompare = application.formData.declaredAnnualIncome || profile.annualIncome;
    if (incomeToCompare > rules.maxAnnualIncome) {
      const msg = `Declared annual family income (₹${incomeToCompare.toLocaleString('en-IN')}) exceeds the sample limit of ₹${rules.maxAnnualIncome.toLocaleString('en-IN')}.`;
      checks.push({
        id: 'chk_elig_income',
        category: 'eligibility',
        label: 'Sample Income Threshold Rule',
        status: 'ineligible',
        reason: msg,
        nextStep: 'Verify your annual household income entry or explore alternative non-income-capped services.',
      });
      eligibilityIssues.push(msg);
      correctionChecklist.push({
        stepNumber: correctionChecklist.length + 1,
        title: 'Verify declared annual income',
        reason: msg,
        actionType: 'fix_application',
        targetFieldOrDoc: 'declaredAnnualIncome',
        suggestedStep: 'Confirm whether your household income matches your official income certificate.',
      });
    } else {
      checks.push({
        id: 'chk_elig_income',
        category: 'eligibility',
        label: 'Sample Income Threshold Rule',
        status: 'passed',
        reason: `Annual family income (₹${incomeToCompare.toLocaleString('en-IN')}) is within the ₹${rules.maxAnnualIncome.toLocaleString('en-IN')} sample limit.`,
      });
    }
  }

  if (typeof rules.minAcademicPercentage === 'number') {
    const score = application.formData.declaredAcademicPercentage ?? profile.academicPercentage;
    if (score < rules.minAcademicPercentage) {
      const msg = `Academic score (${score}%) is below the sample minimum requirement of ${rules.minAcademicPercentage}%.`;
      checks.push({
        id: 'chk_elig_acad',
        category: 'eligibility',
        label: 'Sample Academic Merit Rule',
        status: 'ineligible',
        reason: msg,
        nextStep: 'Ensure your latest cumulative percentage is entered accurately.',
      });
      eligibilityIssues.push(msg);
      correctionChecklist.push({
        stepNumber: correctionChecklist.length + 1,
        title: 'Verify academic percentage',
        reason: msg,
        actionType: 'update_passport',
        targetFieldOrDoc: 'academicPercentage',
        suggestedStep: 'Update your academic score in Citizen Passport if a newer marksheet is available.',
      });
    } else {
      checks.push({
        id: 'chk_elig_acad',
        category: 'eligibility',
        label: 'Sample Academic Merit Rule',
        status: 'passed',
        reason: `Academic score (${score}%) meets the ${rules.minAcademicPercentage}% sample requirement.`,
      });
    }
  }

  if (typeof rules.minAge === 'number' || typeof rules.maxAge === 'number') {
    const age = calculateAge(profile.dateOfBirth);
    if (age === null) {
      checks.push({
        id: 'chk_elig_age',
        category: 'eligibility',
        label: 'Sample Age Eligibility Rule',
        status: 'missing',
        reason: 'Date of birth is required to evaluate age eligibility.',
        nextStep: 'Add your date of birth in Citizen Passport.',
      });
      missingItems.push('Date of Birth for age check');
    } else if (
      (typeof rules.minAge === 'number' && age < rules.minAge) ||
      (typeof rules.maxAge === 'number' && age > rules.maxAge)
    ) {
      const rangeText = `${rules.minAge ?? 0}–${rules.maxAge ?? '100+'} years`;
      const msg = `Applicant age (${age} years) falls outside the sample eligible range (${rangeText}).`;
      checks.push({
        id: 'chk_elig_age',
        category: 'eligibility',
        label: 'Sample Age Eligibility Rule',
        status: 'ineligible',
        reason: msg,
        nextStep: 'Check date of birth accuracy in Citizen Passport.',
      });
      eligibilityIssues.push(msg);
    } else {
      checks.push({
        id: 'chk_elig_age',
        category: 'eligibility',
        label: 'Sample Age Eligibility Rule',
        status: 'passed',
        reason: `Applicant age (${age} years) meets the sample age criteria.`,
      });
    }
  }

  // 5. Cross-Field Consistency Checks
  const nameMismatch =
    application.formData.applicantName.trim().toLowerCase() !== profile.fullName.trim().toLowerCase();
  if (nameMismatch) {
    const msg = `Applicant name in form ("${application.formData.applicantName}") does not match Citizen Passport ("${profile.fullName}").`;
    checks.push({
      id: 'chk_consistency_name',
      category: 'consistency',
      label: 'Applicant Name Consistency',
      status: 'inconsistent',
      reason: msg,
      nextStep: 'Align the applicant name with your Citizen Passport identity record.',
    });
    inconsistencies.push(msg);
    correctionChecklist.push({
      stepNumber: correctionChecklist.length + 1,
      title: 'Fix applicant name mismatch',
      reason: msg,
      actionType: 'fix_application',
      targetFieldOrDoc: 'applicantName',
      suggestedStep: `Update the form applicant name to "${profile.fullName}".`,
    });
  } else {
    checks.push({
      id: 'chk_consistency_name',
      category: 'consistency',
      label: 'Applicant Name Consistency',
      status: 'passed',
      reason: 'Form applicant name matches verified Citizen Passport identity.',
    });
  }

  if (
    typeof application.formData.declaredAnnualIncome === 'number' &&
    profile.annualIncome > 0 &&
    Math.abs(application.formData.declaredAnnualIncome - profile.annualIncome) > 1000
  ) {
    const msg = `Form income (₹${application.formData.declaredAnnualIncome.toLocaleString('en-IN')}) differs from Citizen Passport income (₹${profile.annualIncome.toLocaleString('en-IN')}).`;
    checks.push({
      id: 'chk_consistency_income',
      category: 'consistency',
      label: 'Income Record Consistency',
      status: 'inconsistent',
      reason: msg,
      nextStep: 'Synchronize declared annual income between your Citizen Passport and application form.',
    });
    inconsistencies.push(msg);
    correctionChecklist.push({
      stepNumber: correctionChecklist.length + 1,
      title: 'Resolve annual income discrepancy',
      reason: msg,
      actionType: 'fix_application',
      targetFieldOrDoc: 'declaredAnnualIncome',
      suggestedStep: 'Match the declared annual income to your supporting Income Certificate.',
    });
  } else {
    checks.push({
      id: 'chk_consistency_income',
      category: 'consistency',
      label: 'Income Record Consistency',
      status: 'passed',
      reason: 'Declared annual income is consistent with Citizen Passport profile.',
    });
  }

  const passedCount = checks.filter((c) => c.status === 'passed').length;
  const totalCount = Math.max(1, checks.length);
  const completenessPercentage = Math.round((passedCount / totalCount) * 100);
  const isReady =
    missingItems.length === 0 &&
    expiredItems.length === 0 &&
    inconsistencies.length === 0 &&
    eligibilityIssues.length === 0;

  return {
    id: `rep_${crypto.randomBytes(6).toString('hex')}`,
    applicationId: application.id,
    completenessPercentage,
    isReady,
    headline: isReady
      ? 'Your application is ready for submission.'
      : 'Your application is not ready yet.',
    checks,
    missingItems,
    expiredItems,
    inconsistencies,
    eligibilityIssues,
    correctionChecklist,
    evaluatedAt: new Date().toISOString(),
  };
}
