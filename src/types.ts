export type UserRole = 'citizen' | 'officer' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface CitizenProfile {
  id: string;
  userId: string;
  passportCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  email: string;
  addressLine: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  educationLevel: string;
  institutionName: string;
  courseName: string;
  academicPercentage: number;
  occupation: string;
  annualIncome: number;
  householdSize: number;
  bankName: string;
  bankAccountLast4: string;
  bankIfsc: string;
  preferredLanguage: 'en' | 'te';
  updatedAt: string;
}

export interface DocumentHistoryEntry {
  id: string;
  action: string;
  actorName: string;
  timestamp: string;
  note: string;
}

export interface CitizenDocument {
  id: string;
  userId: string;
  documentType: string;
  title: string;
  documentNumberMasked: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  verificationStatus:
    | 'verified_simulated'
    | 'ocr_extracted_unverified'
    | 'pending_review'
    | 'expired'
    | 'rejected';
  verificationSource: string;
  issuedDate: string;
  expiryDate: string;
  lastUpdatedAt: string;
  extractedSummary?: string;
  history: DocumentHistoryEntry[];
}

export interface ConsentRecord {
  id: string;
  userId: string;
  serviceId: string;
  serviceName: string;
  sharedFields: string[];
  sharedDocumentTypes: string[];
  granted: boolean;
  grantedAt: string;
  revokedAt?: string;
  purpose: string;
}

export interface ServiceRequirement {
  id: string;
  serviceId: string;
  mandatoryProfileFields: string[];
  requiredDocuments: Array<{
    documentType: string;
    label: string;
    reason: string;
    mustBeUnexpired: boolean;
  }>;
  eligibilityRules: {
    maxAnnualIncome?: number;
    minAcademicPercentage?: number;
    minAge?: number;
    maxAge?: number;
    requiresStudentStatus?: boolean;
  };
}

export interface GovernmentService {
  id: string;
  code: string;
  name: string;
  category:
    | 'Education and Scholarships'
    | 'Certificates'
    | 'Employment'
    | 'Welfare Schemes'
    | 'Financial Assistance'
    | 'Student Services';
  department: string;
  description: string;
  eligibilitySummary: string;
  procedureSteps: string[];
  estimatedProcessingInfo: string;
  isSampleData: boolean;
  isActive: boolean;
  createdAt: string;
  requirements?: ServiceRequirement | null;
}

export interface ReadinessCheckItem {
  id: string;
  category: 'profile_field' | 'document' | 'eligibility' | 'consistency' | 'consent';
  label: string;
  status: 'passed' | 'missing' | 'expired' | 'inconsistent' | 'ineligible';
  reason: string;
  nextStep?: string;
}

export interface ReadinessReport {
  id: string;
  applicationId: string;
  completenessPercentage: number;
  isReady: boolean;
  headline: string;
  checks: ReadinessCheckItem[];
  missingItems: string[];
  expiredItems: string[];
  inconsistencies: string[];
  eligibilityIssues: string[];
  correctionChecklist: Array<{
    stepNumber: number;
    title: string;
    reason: string;
    actionType: 'update_passport' | 'upload_document' | 'fix_application' | 'grant_consent';
    targetFieldOrDoc: string;
    suggestedStep: string;
  }>;
  aiPlainLanguageExplanation?: string;
  evaluatedAt: string;
}

export type ApplicationStage =
  | 'application_created'
  | 'documents_checked'
  | 'readiness_assessment'
  | 'submitted'
  | 'officer_review'
  | 'correction_required'
  | 'final_decision_approved'
  | 'final_decision_rejected';

export interface ApplicationStatusEvent {
  id: string;
  applicationId: string;
  stage: ApplicationStage;
  label: string;
  note: string;
  actorRole: UserRole | 'system';
  actorName: string;
  timestamp: string;
}

export interface OfficerRemark {
  id: string;
  applicationId: string;
  officerId: string;
  officerName: string;
  decisionType: 'note' | 'correction_requested' | 'approved_demo' | 'rejected_demo';
  remark: string;
  requiredAction?: string;
  createdAt: string;
}

export interface ApplicationRecord {
  id: string;
  trackingId: string;
  userId: string;
  serviceId: string;
  serviceName: string;
  serviceCategory: string;
  assignedOfficerId: string;
  assignedOfficerName: string;
  currentStage: ApplicationStage;
  reusedPassportConsentId?: string;
  formData: {
    applicantName: string;
    declaredAnnualIncome: number;
    declaredInstitution?: string;
    declaredAcademicPercentage?: number;
    statementOfPurpose: string;
    bankAccountConfirmed: boolean;
  };
  requiredCitizenAction?: string;
  submittedAt?: string;
  lastUpdatedAt: string;
  createdAt: string;
  readiness?: ReadinessReport | null;
  history?: ApplicationStatusEvent[];
  remarks?: OfficerRemark[];
  citizenName?: string;
  citizenDistrict?: string;
  readinessCompleteness?: number;
  readinessReady?: boolean;
}

export type NotificationCategory =
  | 'application_status'
  | 'missing_document'
  | 'document_expiry'
  | 'correction_required'
  | 'appointment_reminder'
  | 'grievance_update'
  | 'system';

export interface NotificationItem {
  id: string;
  userId: string;
  category: NotificationCategory;
  title: string;
  message: string;
  relatedApplicationId?: string;
  actionRoute?: string;
  isRead: boolean;
  createdAt: string;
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
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
}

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

export interface GovernmentAnalyticsData {
  generatedAt: string;
  dataSourceNote: string;
  pendingStats: {
    totalApplications: number;
    draftOrReadiness: number;
    awaitingOfficerReview: number;
    activelyInReview: number;
    awaitingCitizenCorrection: number;
    completedDecisions: number;
    averageReadinessPercent: number;
  };
  statusBreakdown: Array<{ stage: string; label: string; count: number }>;
  frequentlyMissingDocuments: Array<{ documentLabel: string; count: number }>;
  serviceDemandTrends: Array<{
    serviceId: string;
    code: string;
    serviceName: string;
    category: string;
    applicationCount: number;
    submittedCount: number;
  }>;
  monthlySummaries: Array<{
    month: string;
    created: number;
    submitted: number;
    completed: number;
    corrections: number;
  }>;
  feedbackSummary: {
    totalResponses: number;
    averageRating: number;
    openIssues: number;
  };
}

export interface CitizenFeedbackRecord {
  id: string;
  userId: string;
  userName: string;
  serviceId?: string;
  serviceName?: string;
  feedbackType: 'rating' | 'suggestion' | 'issue_report';
  rating: number;
  subject: string;
  message: string;
  status: 'received' | 'reviewed';
  createdAt: string;
}

export type GrievanceStatus =
  | 'submitted'
  | 'categorized_routed'
  | 'in_review'
  | 'resolved_demo'
  | 'closed_demo';

export interface GrievanceTimelineEvent {
  id: string;
  status: GrievanceStatus;
  label: string;
  note: string;
  actorName: string;
  timestamp: string;
}

export interface GrievanceRecord {
  id: string;
  trackingId: string;
  userId: string;
  citizenName: string;
  language: 'en' | 'te';
  subject: string;
  description: string;
  relatedApplicationTrackingId?: string;
  aiCategory: string;
  aiSummary: string;
  routedDepartment: string;
  priority: 'Standard' | 'Urgent';
  aiSource: 'gemini' | 'demo_fallback';
  status: GrievanceStatus;
  officerResolutionNote?: string;
  timeline: GrievanceTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export type AppointmentStatus = 'confirmed' | 'rescheduled' | 'cancelled';

export interface AppointmentRecord {
  id: string;
  bookingCode: string;
  userId: string;
  citizenName: string;
  department: string;
  serviceId?: string;
  serviceName?: string;
  appointmentDate: string;
  timeSlot: string;
  purpose: string;
  status: AppointmentStatus;
  reminderMessage: string;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeArticle {
  id: string;
  serviceId?: string;
  category: string;
  department: string;
  title: string;
  summary: string;
  guidelines: string[];
  faqs: Array<{ question: string; answer: string }>;
  sourceDocumentTitle: string;
  sourceReferenceCode: string;
  lastUpdatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  timestamp: string;
}
