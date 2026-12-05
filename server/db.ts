import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { hashPassword } from './auth.ts';
import type { DatabaseSchema, AuditLogEntry, NotificationItem } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE_PATH = path.resolve(DATA_DIR, 'civinexa_db.json');

export function getUploadsDir(): string {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  return UPLOADS_DIR;
}

function createInitialSeed(): DatabaseSchema {
  const now = '2026-12-05T09:00:00.000Z';
  const raviPassHash = hashPassword('CitizenDemo@2026');
  const ananyaPassHash = hashPassword('CitizenDemo@2026');
  const officerPassHash = hashPassword('OfficerDemo@2026');

  return {
    adminCredentialHash: '',
    users: [
      {
        id: 'usr_ravi',
        name: 'Ravi Kumar',
        email: 'ravi.kumar@demo.civinexa.org',
        passwordHash: raviPassHash,
        role: 'citizen',
        avatarUrl: '/src/assets/images/citizen_ravi_avatar_1796484465697.jpg',
        isActive: true,
        createdAt: '2026-10-12T08:30:00.000Z',
      },
      {
        id: 'usr_ananya',
        name: 'Ananya Reddy',
        email: 'ananya.reddy@demo.civinexa.org',
        passwordHash: ananyaPassHash,
        role: 'citizen',
        isActive: true,
        createdAt: '2026-09-18T10:15:00.000Z',
      },
      {
        id: 'usr_officer1',
        name: 'Rajeshwar Rao',
        email: 'officer.rao@demo.civinexa.org',
        passwordHash: officerPassHash,
        role: 'officer',
        department: 'Directorate of Higher Education & Student Welfare (Sample)',
        avatarUrl: '/src/assets/images/officer_portrait_avatar_1796484466369.jpg',
        isActive: true,
        createdAt: '2026-06-01T09:00:00.000Z',
      },
      {
        id: 'usr_officer2',
        name: 'Priya Deshmukh',
        email: 'officer.deshmukh@demo.civinexa.org',
        passwordHash: officerPassHash,
        role: 'officer',
        department: 'District Revenue & Civic Certificates Unit (Sample)',
        isActive: true,
        createdAt: '2026-06-15T09:00:00.000Z',
      },
    ],
    citizen_profiles: [
      {
        id: 'prof_ravi',
        userId: 'usr_ravi',
        passportCode: 'CNX-PASS-2026-8419',
        fullName: 'Ravi Kumar',
        dateOfBirth: '2006-05-14',
        gender: 'Male',
        phone: '9849012345',
        email: 'ravi.kumar@demo.civinexa.org',
        addressLine: '14-2-88 Vidyanagar Colony, Hanamkonda',
        city: 'Warangal',
        district: 'Hanamkonda',
        state: 'Telangana',
        postalCode: '506001',
        educationLevel: 'Undergraduate (B.Tech CSE - Year 2)',
        institutionName: 'Kakatiya Institute of Technology (Sample)',
        courseName: 'B.Tech Computer Science & Engineering',
        academicPercentage: 86.5,
        occupation: 'Full-Time University Student',
        annualIncome: 185000,
        householdSize: 4,
        bankName: 'State Sample Civic Bank',
        bankAccountLast4: '4829',
        bankIfsc: 'SSCB0004829',
        preferredLanguage: 'en',
        updatedAt: '2026-12-01T11:20:00.000Z',
      },
      {
        id: 'prof_ananya',
        userId: 'usr_ananya',
        passportCode: 'CNX-PASS-2026-3902',
        fullName: 'Ananya Reddy',
        dateOfBirth: '2003-11-22',
        gender: 'Female',
        phone: '9912345678',
        email: 'ananya.reddy@demo.civinexa.org',
        addressLine: 'Plot 42, Madhapur Road, Serilingampally',
        city: 'Hyderabad',
        district: 'Rangareddy',
        state: 'Telangana',
        postalCode: '500081',
        educationLevel: 'Postgraduate (M.Sc Data Science)',
        institutionName: 'Osmania Civic University (Sample)',
        courseName: 'M.Sc Data Science',
        academicPercentage: 91.2,
        occupation: 'Postgraduate Student',
        annualIncome: 210000,
        householdSize: 3,
        bankName: 'Deccan Sample Bank',
        bankAccountLast4: '9104',
        bankIfsc: 'DSCB0009104',
        preferredLanguage: 'te',
        updatedAt: '2026-11-28T14:00:00.000Z',
      },
    ],
    citizen_documents: [
      {
        id: 'doc_ravi_id',
        userId: 'usr_ravi',
        documentType: 'identity_card',
        title: 'Sample Citizen Identity Card',
        documentNumberMasked: 'XXXX-XXXX-8419',
        fileName: 'ravi_sample_citizen_id.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 184320,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Citizen Registry (Demo)',
        issuedDate: '2021-08-15',
        expiryDate: '2031-08-15',
        lastUpdatedAt: '2026-10-12T08:45:00.000Z',
        extractedSummary: 'Sample ID verified for Ravi Kumar, Hanamkonda, Telangana.',
        history: [
          {
            id: 'dh_1',
            action: 'Uploaded & Verified (Simulated)',
            actorName: 'Ravi Kumar',
            timestamp: '2026-10-12T08:45:00.000Z',
            note: 'Initial Citizen Passport onboarding with simulated registry check.',
          },
        ],
      },
      {
        id: 'doc_ravi_edu',
        userId: 'usr_ravi',
        documentType: 'educational_certificate',
        title: 'University Bonafide & Semester Transcript (Sample)',
        documentNumberMasked: 'KITW-2025-CS-114',
        fileName: 'ravi_bonafide_marksheet.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 245100,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Academic Vault (Demo)',
        issuedDate: '2026-07-10',
        expiryDate: '2026-12-28',
        lastUpdatedAt: '2026-11-04T15:10:00.000Z',
        extractedSummary: 'B.Tech CSE Year 2 enrollment confirmed · Cumulative score 86.5%.',
        history: [
          {
            id: 'dh_2',
            action: 'Uploaded & Verified (Simulated)',
            actorName: 'Ravi Kumar',
            timestamp: '2026-11-04T15:10:00.000Z',
            note: 'Academic enrollment verified via sample institution connector.',
          },
        ],
      },
      {
        id: 'doc_ravi_bank',
        userId: 'usr_ravi',
        documentType: 'bank_passbook',
        title: 'Student Bank Passbook Front Page (Sample)',
        documentNumberMasked: 'XXXX-XXXX-4829',
        fileName: 'ravi_bank_passbook.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 128400,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Banking Validation (Demo)',
        issuedDate: '2024-01-12',
        expiryDate: '2030-01-01',
        lastUpdatedAt: '2026-11-04T15:15:00.000Z',
        extractedSummary: 'Account ending 4829 · IFSC SSCB0004829 confirmed.',
        history: [
          {
            id: 'dh_3',
            action: 'Uploaded & Verified (Simulated)',
            actorName: 'Ravi Kumar',
            timestamp: '2026-11-04T15:15:00.000Z',
            note: 'Direct benefit transfer bank reference saved.',
          },
        ],
      },
      {
        id: 'doc_ananya_id',
        userId: 'usr_ananya',
        documentType: 'identity_card',
        title: 'Sample Citizen Identity Card',
        documentNumberMasked: 'XXXX-XXXX-3902',
        fileName: 'ananya_citizen_id.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 192000,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Citizen Registry (Demo)',
        issuedDate: '2020-05-10',
        expiryDate: '2030-05-10',
        lastUpdatedAt: '2026-09-18T10:30:00.000Z',
        history: [],
      },
      {
        id: 'doc_ananya_edu',
        userId: 'usr_ananya',
        documentType: 'educational_certificate',
        title: 'Postgraduate Enrollment Certificate (Sample)',
        documentNumberMasked: 'OCU-2025-DS-082',
        fileName: 'ananya_pg_enrollment.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 210400,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Academic Vault (Demo)',
        issuedDate: '2026-08-01',
        expiryDate: '2027-07-31',
        lastUpdatedAt: '2026-09-19T09:10:00.000Z',
        history: [],
      },
      {
        id: 'doc_ananya_inc',
        userId: 'usr_ananya',
        documentType: 'income_certificate',
        title: 'Household Annual Income Certificate (Sample)',
        documentNumberMasked: 'INC-2026-HYD-9021',
        fileName: 'ananya_income_cert.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 178500,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Revenue Portal (Demo)',
        issuedDate: '2026-04-15',
        expiryDate: '2027-04-14',
        lastUpdatedAt: '2026-09-19T09:15:00.000Z',
        history: [],
      },
      {
        id: 'doc_ananya_bank',
        userId: 'usr_ananya',
        documentType: 'bank_passbook',
        title: 'Bank Passbook Copy (Sample)',
        documentNumberMasked: 'XXXX-XXXX-9104',
        fileName: 'ananya_bank.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 140000,
        verificationStatus: 'verified_simulated',
        verificationSource: 'Simulated Banking Validation (Demo)',
        issuedDate: '2024-03-01',
        expiryDate: '2029-03-01',
        lastUpdatedAt: '2026-09-19T09:18:00.000Z',
        history: [],
      },
    ],
    consent_records: [
      {
        id: 'con_ananya_1',
        userId: 'usr_ananya',
        serviceId: 'srv_scholarship',
        serviceName: 'State Merit-cum-Means Scholarship (Sample Scheme)',
        sharedFields: ['fullName', 'dateOfBirth', 'addressLine', 'educationLevel', 'annualIncome', 'bankAccountLast4'],
        sharedDocumentTypes: ['identity_card', 'educational_certificate', 'income_certificate', 'bank_passbook'],
        granted: true,
        grantedAt: '2026-11-29T10:00:00.000Z',
        purpose: 'Reuse verified Citizen Passport records for scholarship eligibility review.',
      },
    ],
    service_categories: [
      {
        id: 'cat_edu',
        name: 'Education and Scholarships',
        description: 'Merit grants, tuition reimbursements, and academic financial support (sample schemes).',
      },
      {
        id: 'cat_cert',
        name: 'Certificates',
        description: 'Sample residence, income, and civic identity verification certificates.',
      },
      {
        id: 'cat_emp',
        name: 'Employment',
        description: 'Youth apprenticeship registration and vocational skill placement programs.',
      },
      {
        id: 'cat_welfare',
        name: 'Welfare Schemes',
        description: 'Household social protection and senior citizen support grants.',
      },
      {
        id: 'cat_fin',
        name: 'Financial Assistance',
        description: 'Micro-enterprise interest subsidies and livelihood credit facilitation.',
      },
      {
        id: 'cat_student',
        name: 'Student Services',
        description: 'Student transit passes, hostel fee support, and campus welfare services.',
      },
    ],
    government_services: [
      {
        id: 'srv_scholarship',
        code: 'EDU-SCH-2026',
        name: 'State Merit-cum-Means Scholarship (Sample Scheme)',
        category: 'Education and Scholarships',
        department: 'Directorate of Higher Education & Student Welfare (Sample)',
        description:
          'Annual tuition and academic stipend for meritorious undergraduate and postgraduate students from low- and middle-income households.',
        eligibilitySummary:
          'Sample Rule: Enrolled student · Academic score ≥ 75% · Annual household income ≤ ₹2,50,000 · Valid unexpired Income Certificate.',
        procedureSteps: [
          'Authorize reuse of Citizen Passport identity, education, and bank fields.',
          'Attach verified Educational Certificate, Income Certificate, Citizen ID, and Bank Passbook.',
          'Run the Intelligent Application Readiness Engine to verify 100% completeness.',
          'Submit application for human officer verification and decision recording.',
        ],
        estimatedProcessingInfo: 'Sample Demo SLA: 7–10 working days after complete submission',
        isSampleData: true,
        isActive: true,
        createdAt: '2026-08-01T00:00:00.000Z',
      },
      {
        id: 'srv_income_cert',
        code: 'REV-INC-2026',
        name: 'Unified Household Income Certificate (Sample Service)',
        category: 'Certificates',
        department: 'District Revenue & Civic Certificates Unit (Sample)',
        description:
          'Issues a standardized digital household income certificate valid for 12 months across educational and welfare applications.',
        eligibilitySummary:
          'Sample Rule: Resident of the district · Valid Citizen Identity Card · Verified residential address.',
        procedureSteps: [
          'Verify residential address and household occupation in Citizen Passport.',
          'Attach Citizen Identity Card and self-declaration.',
          'Pass Readiness Engine check and submit for Revenue Officer inspection.',
        ],
        estimatedProcessingInfo: 'Sample Demo SLA: 3–5 working days',
        isSampleData: true,
        isActive: true,
        createdAt: '2026-08-01T00:00:00.000Z',
      },
      {
        id: 'srv_yuva_emp',
        code: 'EMP-YUV-2026',
        name: 'Yuva Skill & Apprenticeship Registration (Sample Scheme)',
        category: 'Employment',
        department: 'State Employment & Vocational Training Board (Sample)',
        description:
          'Connects graduates and diploma holders with paid public-private technical apprenticeships and stipend support.',
        eligibilitySummary:
          'Sample Rule: Age 18–28 years · Academic score ≥ 60% · Valid Identity and Educational Certificates.',
        procedureSteps: [
          'Reuse Citizen Passport education and contact records.',
          'Attach Identity Card and Educational Certificate.',
          'Submit after Readiness Assessment passes.',
        ],
        estimatedProcessingInfo: 'Sample Demo SLA: 5 working days',
        isSampleData: true,
        isActive: true,
        createdAt: '2026-08-05T00:00:00.000Z',
      },
      {
        id: 'srv_welfare_family',
        code: 'WEL-FAM-2026',
        name: 'Household Social Security & Welfare Grant (Sample Scheme)',
        category: 'Welfare Schemes',
        department: 'Department of Social Welfare (Sample)',
        description:
          'Quarterly direct-benefit household assistance for eligible families requiring essential livelihood support.',
        eligibilitySummary:
          'Sample Rule: Annual household income ≤ ₹1,80,000 · Valid Identity Card, Income Certificate, and Bank Passbook.',
        procedureSteps: [
          'Confirm household income and bank routing details via Citizen Passport.',
          'Verify unexpired Income Certificate and Bank Passbook.',
          'Submit for welfare officer review.',
        ],
        estimatedProcessingInfo: 'Sample Demo SLA: 10–14 working days',
        isSampleData: true,
        isActive: true,
        createdAt: '2026-08-10T00:00:00.000Z',
      },
      {
        id: 'srv_artisan_fin',
        code: 'FIN-ART-2026',
        name: 'Micro-Enterprise & Artisan Interest Subsidy (Sample Scheme)',
        category: 'Financial Assistance',
        department: 'Small Enterprise & Livelihood Cell (Sample)',
        description:
          'Provides interest subvention on working-capital micro-loans for registered artisans and self-employed citizens.',
        eligibilitySummary:
          'Sample Rule: Age ≥ 21 years · Annual income ≤ ₹3,00,000 · Valid Identity Card and Bank Passbook.',
        procedureSteps: [
          'Verify occupation and bank details in Citizen Passport.',
          'Attach Identity Card, Income Certificate, and Bank Passbook.',
          'Complete Readiness Check and submit.',
        ],
        estimatedProcessingInfo: 'Sample Demo SLA: 7 working days',
        isSampleData: true,
        isActive: true,
        createdAt: '2026-08-15T00:00:00.000Z',
      },
      {
        id: 'srv_student_pass',
        code: 'STU-BUS-2026',
        name: 'Student Metro & Campus Transit Pass (Sample Service)',
        category: 'Student Services',
        department: 'Metropolitan Student Mobility Authority (Sample)',
        description:
          'Subsidized semester transit pass for school, college, and university students commuting to campus.',
        eligibilitySummary:
          'Sample Rule: Active student · Age 15–28 years · Valid Identity Card and University Bonafide Certificate.',
        procedureSteps: [
          'Reuse student institution and address fields from Citizen Passport.',
          'Attach Citizen ID and Educational Bonafide Certificate.',
          'Submit after Readiness Check confirms enrollment.',
        ],
        estimatedProcessingInfo: 'Sample Demo SLA: 2–3 working days',
        isSampleData: true,
        isActive: true,
        createdAt: '2026-08-20T00:00:00.000Z',
      },
    ],
    service_requirements: [
      {
        id: 'req_scholarship',
        serviceId: 'srv_scholarship',
        mandatoryProfileFields: [
          'fullName',
          'dateOfBirth',
          'phone',
          'addressLine',
          'district',
          'educationLevel',
          'institutionName',
          'academicPercentage',
          'annualIncome',
          'bankAccountLast4',
          'bankIfsc',
        ],
        requiredDocuments: [
          {
            documentType: 'identity_card',
            label: 'Citizen Identity Card (Sample)',
            reason: 'Confirms applicant identity and regional residency.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'educational_certificate',
            label: 'Educational Bonafide / Marksheet',
            reason: 'Verifies active enrollment and academic merit score.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'income_certificate',
            label: 'Official Household Income Certificate',
            reason: 'Mandatory to validate family income against the ₹2,50,000 scholarship ceiling.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'bank_passbook',
            label: 'Bank Account Passbook / Routing Proof',
            reason: 'Ensures scholarship funds route accurately to the student account.',
            mustBeUnexpired: true,
          },
        ],
        eligibilityRules: {
          maxAnnualIncome: 250000,
          minAcademicPercentage: 75,
          minAge: 16,
          maxAge: 30,
          requiresStudentStatus: true,
        },
      },
      {
        id: 'req_income_cert',
        serviceId: 'srv_income_cert',
        mandatoryProfileFields: ['fullName', 'dateOfBirth', 'phone', 'addressLine', 'district', 'occupation', 'annualIncome'],
        requiredDocuments: [
          {
            documentType: 'identity_card',
            label: 'Citizen Identity Card (Sample)',
            reason: 'Verifies identity of the household applicant.',
            mustBeUnexpired: true,
          },
        ],
        eligibilityRules: {
          minAge: 18,
        },
      },
      {
        id: 'req_yuva_emp',
        serviceId: 'srv_yuva_emp',
        mandatoryProfileFields: ['fullName', 'dateOfBirth', 'phone', 'educationLevel', 'institutionName', 'academicPercentage'],
        requiredDocuments: [
          {
            documentType: 'identity_card',
            label: 'Citizen Identity Card (Sample)',
            reason: 'Verifies applicant age and identity.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'educational_certificate',
            label: 'Educational Qualification Certificate',
            reason: 'Confirms degree or diploma completion for apprenticeship matching.',
            mustBeUnexpired: true,
          },
        ],
        eligibilityRules: {
          minAcademicPercentage: 60,
          minAge: 18,
          maxAge: 28,
        },
      },
      {
        id: 'req_welfare_family',
        serviceId: 'srv_welfare_family',
        mandatoryProfileFields: ['fullName', 'phone', 'addressLine', 'district', 'annualIncome', 'bankAccountLast4', 'bankIfsc'],
        requiredDocuments: [
          {
            documentType: 'identity_card',
            label: 'Citizen Identity Card (Sample)',
            reason: 'Verifies head of household identity.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'income_certificate',
            label: 'Official Household Income Certificate',
            reason: 'Verifies household income falls below ₹1,80,000.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'bank_passbook',
            label: 'Bank Account Passbook',
            reason: 'Required for direct quarterly benefit transfer.',
            mustBeUnexpired: true,
          },
        ],
        eligibilityRules: {
          maxAnnualIncome: 180000,
        },
      },
      {
        id: 'req_artisan_fin',
        serviceId: 'srv_artisan_fin',
        mandatoryProfileFields: ['fullName', 'dateOfBirth', 'phone', 'occupation', 'annualIncome', 'bankAccountLast4', 'bankIfsc'],
        requiredDocuments: [
          {
            documentType: 'identity_card',
            label: 'Citizen Identity Card (Sample)',
            reason: 'Verifies applicant age and identity.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'income_certificate',
            label: 'Official Household Income Certificate',
            reason: 'Confirms eligibility under the ₹3,00,000 livelihood ceiling.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'bank_passbook',
            label: 'Bank Account Passbook',
            reason: 'Required for interest subvention credit.',
            mustBeUnexpired: true,
          },
        ],
        eligibilityRules: {
          maxAnnualIncome: 300000,
          minAge: 21,
        },
      },
      {
        id: 'req_student_pass',
        serviceId: 'srv_student_pass',
        mandatoryProfileFields: ['fullName', 'dateOfBirth', 'addressLine', 'educationLevel', 'institutionName'],
        requiredDocuments: [
          {
            documentType: 'identity_card',
            label: 'Citizen Identity Card (Sample)',
            reason: 'Used to print student photo/ID details on transit pass.',
            mustBeUnexpired: true,
          },
          {
            documentType: 'educational_certificate',
            label: 'University Bonafide Certificate',
            reason: 'Verifies active semester enrollment at a recognized institution.',
            mustBeUnexpired: true,
          },
        ],
        eligibilityRules: {
          minAge: 15,
          maxAge: 28,
          requiresStudentStatus: true,
        },
      },
    ],
    applications: [
      {
        id: 'app_demo_ananya_1',
        trackingId: 'CNX-2026-1042',
        userId: 'usr_ananya',
        serviceId: 'srv_scholarship',
        serviceName: 'State Merit-cum-Means Scholarship (Sample Scheme)',
        serviceCategory: 'Education and Scholarships',
        assignedOfficerId: 'usr_officer1',
        assignedOfficerName: 'Rajeshwar Rao',
        currentStage: 'officer_review',
        reusedPassportConsentId: 'con_ananya_1',
        formData: {
          applicantName: 'Ananya Reddy',
          declaredAnnualIncome: 210000,
          declaredInstitution: 'Osmania Civic University (Sample)',
          declaredAcademicPercentage: 91.2,
          statementOfPurpose: 'Pursuing M.Sc Data Science research with focus on public health analytics.',
          bankAccountConfirmed: true,
        },
        submittedAt: '2026-11-29T10:12:00.000Z',
        lastUpdatedAt: '2026-12-01T14:30:00.000Z',
        createdAt: '2026-11-29T09:50:00.000Z',
      },
      {
        id: 'app_demo_ananya_2',
        trackingId: 'CNX-2026-0987',
        userId: 'usr_ananya',
        serviceId: 'srv_student_pass',
        serviceName: 'Student Metro & Campus Transit Pass (Sample Service)',
        serviceCategory: 'Student Services',
        assignedOfficerId: 'usr_officer2',
        assignedOfficerName: 'Priya Deshmukh',
        currentStage: 'final_decision_approved',
        reusedPassportConsentId: 'con_ananya_1',
        formData: {
          applicantName: 'Ananya Reddy',
          declaredAnnualIncome: 210000,
          declaredInstitution: 'Osmania Civic University (Sample)',
          declaredAcademicPercentage: 91.2,
          statementOfPurpose: 'Daily metro commute between Madhapur and university campus.',
          bankAccountConfirmed: true,
        },
        submittedAt: '2026-10-14T11:00:00.000Z',
        lastUpdatedAt: '2026-10-19T16:40:00.000Z',
        createdAt: '2026-10-14T10:30:00.000Z',
      },
      {
        id: 'app_demo_ananya_3',
        trackingId: 'CNX-2026-1019',
        userId: 'usr_ananya',
        serviceId: 'srv_income_cert',
        serviceName: 'Unified Household Income Certificate (Sample Service)',
        serviceCategory: 'Certificates',
        assignedOfficerId: 'usr_officer2',
        assignedOfficerName: 'Priya Deshmukh',
        currentStage: 'correction_required',
        reusedPassportConsentId: 'con_ananya_1',
        formData: {
          applicantName: 'Ananya Reddy',
          declaredAnnualIncome: 210000,
          statementOfPurpose: 'Annual household certificate renewal for academic year 2026–27.',
          bankAccountConfirmed: true,
        },
        requiredCitizenAction: 'Please confirm ward number in residential address field and resubmit.',
        submittedAt: '2026-11-22T09:20:00.000Z',
        lastUpdatedAt: '2026-11-26T11:15:00.000Z',
        createdAt: '2026-11-22T09:00:00.000Z',
      },
    ],
    application_documents: [
      {
        id: 'ad_1',
        applicationId: 'app_demo_ananya_1',
        citizenDocumentId: 'doc_ananya_id',
        documentType: 'identity_card',
        title: 'Sample Citizen Identity Card',
        verificationStatus: 'verified_simulated',
        attachedAt: '2026-11-29T10:05:00.000Z',
      },
      {
        id: 'ad_2',
        applicationId: 'app_demo_ananya_1',
        citizenDocumentId: 'doc_ananya_edu',
        documentType: 'educational_certificate',
        title: 'Postgraduate Enrollment Certificate (Sample)',
        verificationStatus: 'verified_simulated',
        attachedAt: '2026-11-29T10:05:00.000Z',
      },
      {
        id: 'ad_3',
        applicationId: 'app_demo_ananya_1',
        citizenDocumentId: 'doc_ananya_inc',
        documentType: 'income_certificate',
        title: 'Household Annual Income Certificate (Sample)',
        verificationStatus: 'verified_simulated',
        attachedAt: '2026-11-29T10:05:00.000Z',
      },
      {
        id: 'ad_4',
        applicationId: 'app_demo_ananya_1',
        citizenDocumentId: 'doc_ananya_bank',
        documentType: 'bank_passbook',
        title: 'Bank Passbook Copy (Sample)',
        verificationStatus: 'verified_simulated',
        attachedAt: '2026-11-29T10:05:00.000Z',
      },
    ],
    readiness_reports: [
      {
        id: 'rep_ananya_1',
        applicationId: 'app_demo_ananya_1',
        completenessPercentage: 100,
        isReady: true,
        headline: 'Your application is ready for submission.',
        checks: [
          {
            id: 'chk_1',
            category: 'document',
            label: 'All 4 Required Documents Verified (Simulated)',
            status: 'passed',
            reason: 'Identity, Academic, Income, and Bank records are present and unexpired.',
          },
          {
            id: 'chk_2',
            category: 'eligibility',
            label: 'Sample Scholarship Eligibility Met',
            status: 'passed',
            reason: 'Academic score 91.2% ≥ 75% and household income ₹2,10,000 ≤ ₹2,50,000.',
          },
        ],
        missingItems: [],
        expiredItems: [],
        inconsistencies: [],
        eligibilityIssues: [],
        correctionChecklist: [],
        aiPlainLanguageExplanation:
          'All deterministic scholarship rules and supporting document checks passed (100%). Ready for human officer review.',
        evaluatedAt: '2026-11-29T10:10:00.000Z',
      },
    ],
    application_status_history: [
      {
        id: 'ash_1',
        applicationId: 'app_demo_ananya_1',
        stage: 'application_created',
        label: 'Application Created',
        note: 'Started from Citizen Passport with consent.',
        actorRole: 'citizen',
        actorName: 'Ananya Reddy',
        timestamp: '2026-11-29T09:50:00.000Z',
      },
      {
        id: 'ash_2',
        applicationId: 'app_demo_ananya_1',
        stage: 'documents_checked',
        label: 'Documents Checked',
        note: '4 Citizen Passport documents attached.',
        actorRole: 'system',
        actorName: 'CiviNexa Readiness Engine',
        timestamp: '2026-11-29T10:05:00.000Z',
      },
      {
        id: 'ash_3',
        applicationId: 'app_demo_ananya_1',
        stage: 'readiness_assessment',
        label: 'Readiness Assessment',
        note: '100% completeness verified by deterministic rules engine.',
        actorRole: 'system',
        actorName: 'CiviNexa Readiness Engine',
        timestamp: '2026-11-29T10:10:00.000Z',
      },
      {
        id: 'ash_4',
        applicationId: 'app_demo_ananya_1',
        stage: 'submitted',
        label: 'Submitted Successfully',
        note: 'Assigned tracking ID CNX-2026-1042.',
        actorRole: 'citizen',
        actorName: 'Ananya Reddy',
        timestamp: '2026-11-29T10:12:00.000Z',
      },
      {
        id: 'ash_5',
        applicationId: 'app_demo_ananya_1',
        stage: 'officer_review',
        label: 'Officer Review',
        note: 'Assigned to Officer Rajeshwar Rao for manual verification.',
        actorRole: 'officer',
        actorName: 'Rajeshwar Rao',
        timestamp: '2026-12-01T14:30:00.000Z',
      },
      {
        id: 'ash_6',
        applicationId: 'app_demo_ananya_2',
        stage: 'final_decision_approved',
        label: 'Final Decision Recorded',
        note: 'Demo approval recorded by Officer Priya Deshmukh.',
        actorRole: 'officer',
        actorName: 'Priya Deshmukh',
        timestamp: '2026-10-19T16:40:00.000Z',
      },
      {
        id: 'ash_7',
        applicationId: 'app_demo_ananya_3',
        stage: 'correction_required',
        label: 'Correction Required',
        note: 'Ward number clarification requested by Officer Priya Deshmukh.',
        actorRole: 'officer',
        actorName: 'Priya Deshmukh',
        timestamp: '2026-11-26T11:15:00.000Z',
      },
    ],
    officer_remarks: [
      {
        id: 'rem_1',
        applicationId: 'app_demo_ananya_2',
        officerId: 'usr_officer2',
        officerName: 'Priya Deshmukh',
        decisionType: 'approved_demo',
        remark: 'Bonafide enrollment and citizen ID verified in demo workflow.',
        createdAt: '2026-10-19T16:40:00.000Z',
      },
      {
        id: 'rem_2',
        applicationId: 'app_demo_ananya_3',
        officerId: 'usr_officer2',
        officerName: 'Priya Deshmukh',
        decisionType: 'correction_requested',
        remark: 'Address line requires municipal ward number for revenue circle verification.',
        requiredAction: 'Update residential address with ward number and resubmit.',
        createdAt: '2026-11-26T11:15:00.000Z',
      },
    ],
    notifications: [
      {
        id: 'notif_ravi_1',
        userId: 'usr_ravi',
        category: 'missing_document',
        title: 'Income Certificate Missing for Scholarship Applications',
        message: 'Your Citizen Passport has 3 verified sample documents, but an Official Household Income Certificate is needed for scholarship schemes.',
        actionRoute: '/citizen/passport',
        dedupeKey: 'missing_income_ravi',
        isRead: false,
        createdAt: now,
      },
      {
        id: 'notif_ananya_1',
        userId: 'usr_ananya',
        category: 'correction_required',
        title: 'Correction Requested on CNX-2026-1019',
        message: 'Officer Priya Deshmukh requested your municipal ward number in your residential address.',
        relatedApplicationId: 'app_demo_ananya_3',
        actionRoute: '/applications/app_demo_ananya_3/tracker',
        dedupeKey: 'corr_ananya_3',
        isRead: false,
        createdAt: '2026-11-26T11:15:00.000Z',
      },
    ],
    citizen_feedback: [
      {
        id: 'fb_1',
        userId: 'usr_ananya',
        userName: 'Ananya Reddy',
        serviceId: 'srv_student_pass',
        serviceName: 'Student Metro & Campus Transit Pass (Sample Service)',
        feedbackType: 'rating',
        rating: 5,
        subject: 'Fast pre-fill from Citizen Passport',
        message: 'Reusing my bonafide certificate saved me from scanning and typing my college address again.',
        status: 'reviewed',
        createdAt: '2026-10-20T12:15:00.000Z',
      },
      {
        id: 'fb_2',
        userId: 'usr_ravi',
        userName: 'Ravi Kumar',
        serviceId: 'srv_scholarship',
        serviceName: 'State Merit-cum-Means Scholarship (Sample Scheme)',
        feedbackType: 'suggestion',
        rating: 4,
        subject: 'Telugu voice prompts are helpful',
        message: 'Having Telugu explanations for the scholarship checklist makes it easy for parents to understand required documents.',
        status: 'received',
        createdAt: '2026-12-03T10:00:00.000Z',
      },
    ],
    grievances: [
      {
        id: 'grv_demo_1',
        trackingId: 'GRV-2026-4102',
        userId: 'usr_ravi',
        citizenName: 'Ravi Kumar',
        language: 'en',
        subject: 'Delay in Income Certificate issuance for scholarship deadline',
        description:
          'I applied for my Household Annual Income Certificate 9 working days ago at Hanamkonda Civic Kendra, and my State Merit-cum-Means Scholarship window closes soon. Please expedite verification.',
        relatedApplicationTrackingId: 'CNX-2026-1019',
        aiCategory: 'Certificates & Revenue',
        aiSummary:
          'Citizen requests expedited processing of a pending Household Annual Income Certificate needed before a scholarship deadline.',
        routedDepartment: 'District Revenue & Civic Certificates Unit (Sample)',
        priority: 'Urgent',
        aiSource: 'demo_fallback',
        status: 'in_review',
        officerResolutionNote:
          'Queued for priority field verification at Hanamkonda Revenue Circle (Sample).',
        timeline: [
          {
            id: 'gt_1',
            status: 'submitted',
            label: 'Grievance Submitted',
            note: 'Submitted by Ravi Kumar in English.',
            actorName: 'Ravi Kumar',
            timestamp: '2026-12-01T09:15:00.000Z',
          },
          {
            id: 'gt_2',
            status: 'categorized_routed',
            label: 'AI Categorized & Routed',
            note: 'Categorized under Certificates & Revenue and routed to District Revenue & Civic Certificates Unit (Sample).',
            actorName: 'CiviNexa Grievance Router',
            timestamp: '2026-12-01T09:15:05.000Z',
          },
          {
            id: 'gt_3',
            status: 'in_review',
            label: 'In Officer Review',
            note: 'Assigned to Priya Deshmukh for revenue circle verification check.',
            actorName: 'Priya Deshmukh',
            timestamp: '2026-12-02T11:30:00.000Z',
          },
        ],
        createdAt: '2026-12-01T09:15:00.000Z',
        updatedAt: '2026-12-02T11:30:00.000Z',
      },
      {
        id: 'grv_demo_2',
        trackingId: 'GRV-2026-3890',
        userId: 'usr_ananya',
        citizenName: 'Ananya Reddy',
        language: 'te',
        subject: 'విద్యార్థి మెట్రో పాస్ పునరుద్ధరణలో చిరునామా సరిపోలకపోవడం',
        description:
          'నా కళాశాల ఐడీ మరియు నా సిటిజన్ పాస్‌పోర్ట్‌లోని ఇంటి నంబర్ ఫార్మాట్ తేడాగా చూపిస్తోంది. దయచేసి నా పాస్ దరఖాస్తును సరిదిద్దడానికి సహాయం చేయండి.',
        relatedApplicationTrackingId: 'CNX-2026-1042',
        aiCategory: 'Transit & Student Passes',
        aiSummary:
          'Student reports minor address formatting mismatch between college ID and Citizen Passport during Student Metro & Campus Transit Pass renewal.',
        routedDepartment: 'Urban Student Mobility Authority (Sample)',
        priority: 'Standard',
        aiSource: 'demo_fallback',
        status: 'resolved_demo',
        officerResolutionNote:
          'Address cross-check confirmed with institution bonafide record. Citizen Passport formatting accepted.',
        timeline: [
          {
            id: 'gt_4',
            status: 'submitted',
            label: 'Grievance Submitted',
            note: 'Submitted by Ananya Reddy in Telugu (తెలుగు).',
            actorName: 'Ananya Reddy',
            timestamp: '2026-11-22T10:00:00.000Z',
          },
          {
            id: 'gt_5',
            status: 'categorized_routed',
            label: 'AI Categorized & Routed',
            note: 'Routed to Urban Student Mobility Authority (Sample).',
            actorName: 'CiviNexa Grievance Router',
            timestamp: '2026-11-22T10:00:10.000Z',
          },
          {
            id: 'gt_6',
            status: 'resolved_demo',
            label: 'Resolved (Demo)',
            note: 'Officer confirmed institutional address alignment in Citizen Passport.',
            actorName: 'Rajeshwar Rao',
            timestamp: '2026-11-24T15:20:00.000Z',
          },
        ],
        createdAt: '2026-11-22T10:00:00.000Z',
        updatedAt: '2026-11-24T15:20:00.000Z',
      },
    ],
    appointments: [
      {
        id: 'apt_demo_1',
        bookingCode: 'APT-2026-7314',
        userId: 'usr_ravi',
        citizenName: 'Ravi Kumar',
        department: 'District Revenue & Civic Certificates Unit (Sample)',
        serviceId: 'srv_income_cert',
        serviceName: 'Official Household Income Certificate (Sample Service)',
        appointmentDate: '2026-12-08',
        timeSlot: '10:30 AM - 11:00 AM',
        purpose: 'In-person sample document verification for Income Certificate issuance.',
        status: 'confirmed',
        reminderMessage:
          'Reminder: Bring your Citizen Passport code (CNX-PASS-2026-8419) and original ID copy 15 minutes before 10:30 AM.',
        createdAt: '2026-12-04T11:00:00.000Z',
        updatedAt: '2026-12-04T11:00:00.000Z',
      },
      {
        id: 'apt_demo_2',
        bookingCode: 'APT-2026-6190',
        userId: 'usr_ananya',
        citizenName: 'Ananya Reddy',
        department: 'Directorate of Higher Education & Student Welfare (Sample)',
        serviceId: 'srv_scholarship',
        serviceName: 'State Merit-cum-Means Scholarship (Sample Scheme)',
        appointmentDate: '2026-12-09',
        timeSlot: '02:00 PM - 02:30 PM',
        purpose: 'Scholarship bank passbook verification desk check.',
        status: 'confirmed',
        reminderMessage: 'Reminder: Scheduled for 2026-12-09 at 02:00 PM - 02:30 PM.',
        createdAt: '2026-12-03T16:15:00.000Z',
        updatedAt: '2026-12-03T16:15:00.000Z',
      },
    ],
    knowledge_articles: [
      {
        id: 'kb_scholarship',
        serviceId: 'srv_scholarship',
        category: 'Education and Scholarships',
        department: 'Directorate of Higher Education & Student Welfare (Sample)',
        title: 'State Merit-cum-Means Scholarship Guidelines (Sample)',
        summary:
          'Comprehensive sample guideline detailing eligibility thresholds, required Citizen Passport documents, income limits, and disbursement prerequisites.',
        guidelines: [
          'Applicant must be an actively enrolled undergraduate or postgraduate student in a recognized institution.',
          'Minimum academic aggregate score of 75% in the most recent qualifying examination is required under sample rules.',
          'Annual household family income must not exceed ₹2,50,000, verified by an unexpired Household Income Certificate.',
          'Bank account details (last 4 digits & IFSC) in the Citizen Passport must match the submitted Bank Passbook for Direct Benefit Transfer.',
        ],
        faqs: [
          {
            question: 'What is the income limit for the State Merit-cum-Means Scholarship?',
            answer:
              'Under the sample prototype rules (DEMO-GO-2026-EDU-04), annual household income must be ₹2,50,000 or lower.',
          },
          {
            question: 'Can I submit if my Income Certificate is missing or expired?',
            answer:
              'No. The Readiness Engine blocks submission until an unexpired Household Income Certificate is attached in your Citizen Passport.',
          },
        ],
        sourceDocumentTitle: 'Sample Higher Education Scholarship Operational Circular 2026',
        sourceReferenceCode: 'DEMO-GO-2026-EDU-04',
        lastUpdatedAt: '2026-11-15T10:00:00.000Z',
      },
      {
        id: 'kb_income_cert',
        serviceId: 'srv_income_cert',
        category: 'Certificates',
        department: 'District Revenue & Civic Certificates Unit (Sample)',
        title: 'Household Annual Income Certificate Issuance Guidelines (Sample)',
        summary:
          'Explains mandatory address fields, identity proof requirements, validity period, and municipal ward verification rules.',
        guidelines: [
          'Applicant must provide complete residential address including district, state, postal code, and municipal ward number.',
          'An unexpired Citizen Identity Card and Residence / Address Proof must be attached.',
          'Issued sample income certificates remain valid for 12 months from the date of issue unless otherwise specified.',
        ],
        faqs: [
          {
            question: 'Why might a revenue officer request a correction on my Income Certificate request?',
            answer:
              'Common reasons include an incomplete municipal ward number in the residential address or an expired residence proof document.',
          },
        ],
        sourceDocumentTitle: 'District Revenue Civic Certificates Handbook (Sample)',
        sourceReferenceCode: 'DEMO-REV-2026-CERT-11',
        lastUpdatedAt: '2026-11-10T09:00:00.000Z',
      },
      {
        id: 'kb_citizen_passport',
        category: 'Welfare Schemes',
        department: 'CiviNexa Civic Coordination Architecture (Sample)',
        title: 'Citizen Passport Consent, OCR & Data Reuse Standards',
        summary:
          'Outlines how citizens save verified details once, grant granular consent per service, and use AI OCR safely without mistaking OCR for official verification.',
        guidelines: [
          'Citizens control which profile fields and documents are shared with each government service through explicit Consent Records.',
          'Consent can be revoked at any time from the Citizen Passport Consent Ledger.',
          'Documents scanned via AI Document Scanner (OCR) are marked "Citizen-Confirmed OCR Extract (Unverified)" and always require human officer verification.',
        ],
        faqs: [
          {
            question: 'Does scanning a document with AI OCR officially verify it?',
            answer:
              'No. OCR assists citizens by extracting text into form fields for review. Only authorized government officers perform official verification.',
          },
          {
            question: 'How does CiviNexa notify me about expiring documents?',
            answer:
              'The Smart Notification Center automatically alerts you when any saved document is expired or expiring within 30 days.',
          },
        ],
        sourceDocumentTitle: 'CiviNexa Consent & AI Governance Charter (Demo)',
        sourceReferenceCode: 'DEMO-GOV-2026-PASSPORT-01',
        lastUpdatedAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: 'kb_student_transit',
        serviceId: 'srv_student_pass',
        category: 'Student Services',
        department: 'Urban Student Mobility Authority (Sample)',
        title: 'Student Metro & Campus Transit Pass Guidelines (Sample)',
        summary:
          'Rules covering active student status, bonafide institutional certificates, and discounted transit pass eligibility.',
        guidelines: [
          'Applicant must be an enrolled full-time student aged between 16 and 30 under sample rules.',
          'Requires an unexpired Citizen Identity Card and Educational Certificate / Institutional Bonafide.',
        ],
        faqs: [
          {
            question: 'Is an income certificate required for the Student Transit Pass?',
            answer:
              'No. Only Identity Card and Educational Certificate / Bonafide are required under sample transit pass rules.',
          },
        ],
        sourceDocumentTitle: 'Urban Student Transit Pass Operational Note (Sample)',
        sourceReferenceCode: 'DEMO-TRN-2026-STD-07',
        lastUpdatedAt: '2026-11-18T12:00:00.000Z',
      },
      {
        id: 'kb_grievance_appointments',
        category: 'Financial Assistance',
        department: 'Citizen Redressal & Desk Coordination Cell (Sample)',
        title: 'Grievance Redressal SLA & Smart Desk Appointment Policy (Sample)',
        summary:
          'Procedure for multilingual grievance filing, AI routing transparency, and booking/rescheduling/cancelling in-person verification appointments.',
        guidelines: [
          'Citizens can submit grievances in English or Telugu (తెలుగు); AI categorizes and summarizes complaints to speed routing, while human officers resolve them.',
          'Each grievance receives a unique tracking ID (GRV-2026-XXXX) with timestamped status updates.',
          'Appointments can be rescheduled or cancelled anytime prior to the scheduled slot; cancelled slots are immediately released for other citizens.',
        ],
        faqs: [
          {
            question: 'How do I reschedule or cancel a civic desk appointment?',
            answer:
              'Open the Smart Appointment Booking page, select your confirmed booking, and click Reschedule to choose a new open slot or Cancel to release it.',
          },
        ],
        sourceDocumentTitle: 'Citizen Charter for Grievances & Appointments (Sample)',
        sourceReferenceCode: 'DEMO-CHR-2026-GRV-02',
        lastUpdatedAt: '2026-12-02T10:00:00.000Z',
      },
    ],
    audit_logs: [
      {
        id: 'aud_1',
        actorId: 'system',
        actorName: 'CiviNexa Prototype Seeder',
        actorRole: 'system',
        action: 'SEED_INITIALIZED',
        entityType: 'system',
        entityId: 'demo_v1',
        summary: 'Initialized sample citizens (Ravi Kumar, Ananya Reddy), officers, feedback, grievances, appointments, knowledge articles, and 6 sample government services.',
        timestamp: now,
      },
    ],
  };
}

let cachedDb: DatabaseSchema | null = null;

function migrateDatabase(db: DatabaseSchema): DatabaseSchema {
  const seed = createInitialSeed();
  if (!Array.isArray(db.citizen_feedback)) {
    db.citizen_feedback = seed.citizen_feedback;
  }
  if (!Array.isArray(db.grievances)) {
    db.grievances = seed.grievances;
  }
  if (!Array.isArray(db.appointments)) {
    db.appointments = seed.appointments;
  }
  if (!Array.isArray(db.knowledge_articles)) {
    db.knowledge_articles = seed.knowledge_articles;
  }
  for (const n of db.notifications) {
    if (!n.category) {
      n.category = n.relatedApplicationId ? 'application_status' : 'system';
    }
  }
  return db;
}

export function getDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  getUploadsDir();

  if (fs.existsSync(DB_FILE_PATH)) {
    try {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
      cachedDb = migrateDatabase(JSON.parse(raw) as DatabaseSchema);
      return cachedDb;
    } catch {
      cachedDb = createInitialSeed();
      saveDb(cachedDb);
      return cachedDb;
    }
  }

  cachedDb = createInitialSeed();
  saveDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): void {
  cachedDb = db;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_FILE_PATH);
}

export function resetDemoDatabase(): DatabaseSchema {
  const fresh = createInitialSeed();
  if (cachedDb?.adminCredentialHash) {
    fresh.adminCredentialHash = cachedDb.adminCredentialHash;
  }
  saveDb(fresh);
  return fresh;
}

export function appendAuditLog(
  db: DatabaseSchema,
  entry: Omit<AuditLogEntry, 'id' | 'timestamp'>,
): void {
  db.audit_logs.unshift({
    id: `aud_${crypto.randomBytes(5).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (db.audit_logs.length > 250) {
    db.audit_logs = db.audit_logs.slice(0, 250);
  }
}

/**
 * Generates dynamic, deduplicated Smart Notifications for a citizen:
 * - Expiring documents (within 30 days) or expired documents
 * - Missing documents detected in draft readiness reports or missing Income Certificate
 * - Applications awaiting citizen correction
 */
export function syncSmartNotificationsForUser(db: DatabaseSchema, userId: string): NotificationItem[] {
  const userDocs = db.citizen_documents.filter((d) => d.userId === userId);
  const now = new Date();
  const todayIso = now.toISOString().slice(0, 10);
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let mutated = false;

  const ensureNotification = (item: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>) => {
    const exists = db.notifications.some(
      (n) => n.userId === userId && item.dedupeKey && n.dedupeKey === item.dedupeKey,
    );
    if (!exists) {
      db.notifications.unshift({
        id: `notif_${crypto.randomBytes(5).toString('hex')}`,
        isRead: false,
        createdAt: now.toISOString(),
        ...item,
      });
      mutated = true;
    }
  };

  // 1. Document expiry & near-expiry reminders
  for (const doc of userDocs) {
    if (doc.expiryDate < todayIso) {
      ensureNotification({
        userId,
        category: 'document_expiry',
        title: `Expired Document: ${doc.title}`,
        message: `Your ${doc.title} expired on ${doc.expiryDate}. Renew it in Citizen Passport to avoid readiness blocks.`,
        actionRoute: '/citizen/passport',
        dedupeKey: `expired_${doc.id}_${doc.expiryDate}`,
      });
    } else if (doc.expiryDate <= in30Days) {
      ensureNotification({
        userId,
        category: 'document_expiry',
        title: `Document Expiring Soon: ${doc.title}`,
        message: `Your ${doc.title} expires on ${doc.expiryDate} (within 30 days). Consider uploading a renewed copy.`,
        actionRoute: '/citizen/passport',
        dedupeKey: `expiring_${doc.id}_${doc.expiryDate}`,
      });
    }
  }

  // 2. Missing document alerts from active Readiness Reports
  const userApps = db.applications.filter((a) => a.userId === userId);
  for (const app of userApps) {
    const rep = db.readiness_reports.find((r) => r.applicationId === app.id);
    if (rep && !rep.isReady && rep.missingItems.length > 0) {
      ensureNotification({
        userId,
        category: 'missing_document',
        title: `Missing Requirements on ${app.trackingId}`,
        message: `${app.serviceName} is missing: ${rep.missingItems.join(', ')}.`,
        relatedApplicationId: app.id,
        actionRoute: `/applications/${app.id}/readiness`,
        dedupeKey: `missing_${app.id}_${rep.missingItems.join('_')}`,
      });
    }
    if (app.currentStage === 'correction_required') {
      ensureNotification({
        userId,
        category: 'correction_required',
        title: `Correction Required: ${app.trackingId}`,
        message: app.requiredCitizenAction || `Officer ${app.assignedOfficerName} requested an update on ${app.serviceName}.`,
        relatedApplicationId: app.id,
        actionRoute: `/applications/${app.id}/tracker`,
        dedupeKey: `corr_${app.id}_${app.lastUpdatedAt}`,
      });
    }
  }

  // 3. Smart Appointment Reminders
  const userAppointments = (db.appointments || []).filter(
    (a) => a.userId === userId && a.status !== 'cancelled' && a.appointmentDate >= todayIso,
  );
  for (const apt of userAppointments) {
    ensureNotification({
      userId,
      category: 'appointment_reminder',
      title: `Appointment Reminder: ${apt.bookingCode}`,
      message: `${apt.department} on ${apt.appointmentDate} (${apt.timeSlot}). ${apt.reminderMessage}`,
      actionRoute: '/appointments',
      dedupeKey: `apt_${apt.id}_${apt.appointmentDate}_${apt.timeSlot}`,
    });
  }

  if (mutated) {
    saveDb(db);
  }

  return db.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
