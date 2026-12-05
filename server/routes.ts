import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import multer from 'multer';
import {
  authenticateOptional,
  createSessionToken,
  hashPassword,
  requireAuth,
  requireRole,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import {
  appendAuditLog,
  getDb,
  getUploadsDir,
  resetDemoDatabase,
  saveDb,
  syncSmartNotificationsForUser,
} from './db.ts';
import { computeProfileCompleteness, evaluateApplicationReadiness } from './readiness.ts';
import {
  analyzeAndCategorizeGrievance,
  answerKnowledgeHubQuery,
  extractDocumentWithOcr,
  generateAssistantReply,
  generateOfficerReadinessBrief,
} from './ai.ts';
import {
  computeRealGovernmentAnalytics,
  recommendSchemesForCitizen,
  type CitizenRecommendationInput,
} from './analytics.ts';
import type {
  ApplicationRecord,
  ApplicationStage,
  AppointmentRecord,
  CitizenDocument,
  CitizenFeedbackRecord,
  ConsentRecord,
  GovernmentService,
  GrievanceRecord,
  GrievanceStatus,
  ServiceRequirement,
} from './types.ts';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'text/plain',
]);

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, getUploadsDir());
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
    cb(null, `doc_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const uploadMiddleware = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Please upload PDF, JPG, PNG, or TXT.'));
    }
  },
});

const memoryScanUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type for OCR scanning. Please upload PDF, JPG, PNG, or TXT.'));
    }
  },
});

function sanitizeUser(user: {
  id: string;
  name: string;
  email: string;
  role: string;
  department?: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    avatarUrl: user.avatarUrl,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_DEMO_PASSCODE || '').trim();
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // Health & Platform Stats (public demo counters)
  router.get('/public/overview', (_req, res) => {
    const db = getDb();
    res.json({
      stats: {
        activeServices: db.government_services.filter((s) => s.isActive).length,
        sampleCitizens: db.users.filter((u) => u.role === 'citizen').length,
        trackedApplications: db.applications.length,
        categoriesCount: db.service_categories.length,
      },
      categories: db.service_categories,
      featuredServices: db.government_services.filter((s) => s.isActive).slice(0, 6),
    });
  });

  // --- AUTHENTICATION ---

  router.post('/auth/register', (req, res) => {
    const { name, email, password, phone, district, state, preferredLanguage } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      phone?: string;
      district?: string;
      state?: string;
      preferredLanguage?: 'en' | 'te';
    };

    if (!name || !email || !password || name.trim().length < 2 || password.length < 6) {
      res.status(400).json({ error: 'Please provide your full name, valid email, and a password (min 6 characters).' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const userId = `usr_${crypto.randomBytes(5).toString('hex')}`;
    const now = new Date().toISOString();
    const cleanName = name.trim();

    const newUser = {
      id: userId,
      name: cleanName,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: 'citizen' as const,
      isActive: true,
      createdAt: now,
    };

    const newProfile = {
      id: `prof_${crypto.randomBytes(5).toString('hex')}`,
      userId,
      passportCode: `CNX-PASS-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      fullName: cleanName,
      dateOfBirth: '',
      gender: '',
      phone: (phone || '').trim(),
      email: normalizedEmail,
      addressLine: '',
      city: '',
      district: (district || '').trim(),
      state: (state || 'Telangana').trim(),
      postalCode: '',
      educationLevel: '',
      institutionName: '',
      courseName: '',
      academicPercentage: 0,
      occupation: '',
      annualIncome: 0,
      householdSize: 1,
      bankName: '',
      bankAccountLast4: '',
      bankIfsc: '',
      preferredLanguage: preferredLanguage === 'te' ? ('te' as const) : ('en' as const),
      updatedAt: now,
    };

    db.users.push(newUser);
    db.citizen_profiles.push(newProfile);
    db.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId,
      category: 'system',
      title: 'Welcome to CiviNexa AI',
      message: 'Complete your Citizen Passport once to reuse verified information across services.',
      actionRoute: '/citizen/passport',
      isRead: false,
      createdAt: now,
    });
    appendAuditLog(db, {
      actorId: userId,
      actorName: cleanName,
      actorRole: 'citizen',
      action: 'CITIZEN_REGISTERED',
      entityType: 'user',
      entityId: userId,
      summary: `New citizen account and Citizen Passport (${newProfile.passportCode}) created.`,
    });
    saveDb(db);

    const token = createSessionToken({
      userId: newUser.id,
      email: newUser.email,
      name: newUser.name,
      role: 'citizen',
    });

    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
    });
  });

  router.post('/auth/login', (req, res) => {
    const { email, password, expectedRole } = req.body as {
      email?: string;
      password?: string;
      expectedRole?: 'citizen' | 'officer';
    };

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'This demo account has been deactivated by an administrator.' });
      return;
    }

    if (expectedRole && user.role !== expectedRole) {
      res.status(403).json({ error: `Please use the ${user.role} portal to sign in with this account.` });
      return;
    }

    const token = createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    appendAuditLog(db, {
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'USER_LOGIN',
      entityType: 'session',
      entityId: user.id,
      summary: `${user.role} signed in.`,
    });
    saveDb(db);

    res.json({ token, user: sanitizeUser(user) });
  });

  router.post('/auth/demo-login', (req, res) => {
    const { persona } = req.body as { persona?: 'ravi' | 'ananya' | 'officer' };
    const db = getDb();
    const targetId =
      persona === 'officer' ? 'usr_officer1' : persona === 'ananya' ? 'usr_ananya' : 'usr_ravi';
    const user = db.users.find((u) => u.id === targetId);
    if (!user || !user.isActive) {
      res.status(404).json({ error: 'Sample demo account not available.' });
      return;
    }

    const token = createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    appendAuditLog(db, {
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'DEMO_PERSONA_SIGNIN',
      entityType: 'session',
      entityId: user.id,
      summary: `Demo sign-in as ${user.name} (${user.role}).`,
    });
    saveDb(db);

    res.json({ token, user: sanitizeUser(user) });
  });

  router.get('/auth/admin-status', (_req, res) => {
    const db = getDb();
    const envSet = getEnvAdminPasscode().length > 0;
    const claimed = Boolean(db.adminCredentialHash && db.adminCredentialHash.length > 0);
    res.json({
      configuredByEnv: envSet,
      claimed,
      requiresSetup: !envSet && !claimed,
    });
  });

  router.post('/auth/admin-claim', (req, res) => {
    const { passcode } = req.body as { passcode?: string };
    const db = getDb();
    if (getEnvAdminPasscode().length > 0) {
      res.status(403).json({ error: 'Administrator passcode is managed via server environment configuration.' });
      return;
    }
    if (db.adminCredentialHash && db.adminCredentialHash.length > 0) {
      res.status(409).json({ error: 'Administrator passcode has already been claimed.' });
      return;
    }
    if (!passcode || passcode.trim().length < 8) {
      res.status(400).json({ error: 'Please choose an administrator passcode of at least 8 characters.' });
      return;
    }

    db.adminCredentialHash = hashPassword(passcode.trim());
    appendAuditLog(db, {
      actorId: 'usr_admin',
      actorName: 'Platform Administrator',
      actorRole: 'admin',
      action: 'ADMIN_PASSCODE_CLAIMED',
      entityType: 'security',
      entityId: 'admin',
      summary: 'First-run administrator passcode configured securely on server.',
    });
    saveDb(db);

    const token = createSessionToken({
      userId: 'usr_admin',
      email: 'admin@civinexa.local',
      name: 'Platform Administrator',
      role: 'admin',
    });

    res.status(201).json({
      token,
      user: {
        id: 'usr_admin',
        name: 'Platform Administrator',
        email: 'admin@civinexa.local',
        role: 'admin',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    });
  });

  router.post('/auth/admin-login', (req, res) => {
    const { passcode } = req.body as { passcode?: string };
    if (!passcode) {
      res.status(400).json({ error: 'Administrator passcode is required.' });
      return;
    }

    const db = getDb();
    const envPasscode = getEnvAdminPasscode();
    let valid = false;

    if (envPasscode.length > 0) {
      const a = Buffer.from(passcode.trim(), 'utf8');
      const b = Buffer.from(envPasscode, 'utf8');
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.adminCredentialHash) {
      valid = verifyPassword(passcode.trim(), db.adminCredentialHash);
    } else {
      res.status(400).json({ error: 'Administrator passcode is not configured yet. Please complete first-run setup.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }

    const token = createSessionToken({
      userId: 'usr_admin',
      email: 'admin@civinexa.local',
      name: 'Platform Administrator',
      role: 'admin',
    });

    appendAuditLog(db, {
      actorId: 'usr_admin',
      actorName: 'Platform Administrator',
      actorRole: 'admin',
      action: 'ADMIN_LOGIN',
      entityType: 'session',
      entityId: 'usr_admin',
      summary: 'Administrator signed in.',
    });
    saveDb(db);

    res.json({
      token,
      user: {
        id: 'usr_admin',
        name: 'Platform Administrator',
        email: 'admin@civinexa.local',
        role: 'admin',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    });
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    if (req.authUser!.role === 'admin') {
      res.json({
        user: {
          id: 'usr_admin',
          name: 'Platform Administrator',
          email: 'admin@civinexa.local',
          role: 'admin',
          isActive: true,
          createdAt: new Date().toISOString(),
        },
        unreadNotifications: 0,
      });
      return;
    }

    const user = db.users.find((u) => u.id === req.authUser!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const notifications =
      user.role === 'citizen'
        ? syncSmartNotificationsForUser(db, user.id)
        : db.notifications.filter((n) => n.userId === user.id);
    const unread = notifications.filter((n) => !n.isRead).length;
    res.json({ user: sanitizeUser(user), unreadNotifications: unread });
  });

  router.post('/auth/reset-demo', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = resetDemoDatabase();
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'DEMO_DATA_RESET',
      entityType: 'system',
      entityId: 'demo_v1',
      summary: 'Demo workflow reset to initial Hackathon presentation baseline.',
    });
    saveDb(db);
    res.json({ message: 'Demo state reset to Ravi initial Citizen Passport baseline.' });
  });

  // --- CITIZEN PASSPORT ---

  router.get('/passport', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.userId;
    const profile = db.citizen_profiles.find((p) => p.userId === userId);
    if (!profile) {
      res.status(404).json({ error: 'Citizen Passport not found.' });
      return;
    }
    const documents = db.citizen_documents.filter((d) => d.userId === userId);
    const consents = db.consent_records.filter((c) => c.userId === userId);
    const completeness = computeProfileCompleteness(profile, documents);
    res.json({
      profile,
      documents,
      consents,
      completeness,
    });
  });

  router.put('/passport', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.userId;
    const profile = db.citizen_profiles.find((p) => p.userId === userId);
    if (!profile) {
      res.status(404).json({ error: 'Citizen Passport not found.' });
      return;
    }

    const allowedKeys = [
      'fullName',
      'dateOfBirth',
      'gender',
      'phone',
      'addressLine',
      'city',
      'district',
      'state',
      'postalCode',
      'educationLevel',
      'institutionName',
      'courseName',
      'academicPercentage',
      'occupation',
      'annualIncome',
      'householdSize',
      'bankName',
      'bankAccountLast4',
      'bankIfsc',
      'preferredLanguage',
    ] as const;

    const body = req.body as Record<string, unknown>;
    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        if (key === 'academicPercentage' || key === 'annualIncome' || key === 'householdSize') {
          const num = Number(body[key]);
          if (!Number.isNaN(num) && num >= 0) {
            (profile as unknown as Record<string, unknown>)[key] = num;
          }
        } else if (key === 'preferredLanguage') {
          profile.preferredLanguage = body[key] === 'te' ? 'te' : 'en';
        } else {
          (profile as unknown as Record<string, unknown>)[key] = String(body[key]).trim();
        }
      }
    }
    profile.updatedAt = new Date().toISOString();

    const user = db.users.find((u) => u.id === userId);
    if (user && profile.fullName) {
      user.name = profile.fullName;
    }

    appendAuditLog(db, {
      actorId: userId,
      actorName: profile.fullName,
      actorRole: 'citizen',
      action: 'PASSPORT_UPDATED',
      entityType: 'citizen_profile',
      entityId: profile.id,
      summary: 'Updated Citizen Passport reusable profile fields.',
    });
    saveDb(db);

    const documents = db.citizen_documents.filter((d) => d.userId === userId);
    res.json({
      profile,
      completeness: computeProfileCompleteness(profile, documents),
    });
  });

  router.post(
    '/passport/documents',
    requireAuth,
    requireRole('citizen'),
    uploadMiddleware.single('file'),
    (req: AuthenticatedRequest, res) => {
      const db = getDb();
      const userId = req.authUser!.userId;
      const profile = db.citizen_profiles.find((p) => p.userId === userId);
      const {
        documentType,
        title,
        documentNumberMasked,
        issuedDate,
        expiryDate,
        verificationSource,
        fromOcr,
        extractedSummary: clientExtractedSummary,
      } = req.body as {
        documentType?: string;
        title?: string;
        documentNumberMasked?: string;
        issuedDate?: string;
        expiryDate?: string;
        verificationSource?: string;
        fromOcr?: string;
        extractedSummary?: string;
      };

      if (!documentType || !title) {
        res.status(400).json({ error: 'Document type and title are required.' });
        return;
      }

      const now = new Date().toISOString();
      const todayIso = now.slice(0, 10);
      const safeExpiry = expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(expiryDate) ? expiryDate : '2027-12-31';
      const safeIssued = issuedDate && /^\d{4}-\d{2}-\d{2}$/.test(issuedDate) ? issuedDate : todayIso;
      const isExpired = safeExpiry < todayIso;
      const isOcrConfirmed = fromOcr === 'true';

      let extractedSummary =
        clientExtractedSummary?.trim() || 'Sample document uploaded for Citizen Passport reuse.';
      if (req.file && req.file.mimetype === 'text/plain' && !clientExtractedSummary) {
        try {
          const textContent = fs.readFileSync(req.file.path, 'utf8').slice(0, 180).replace(/\s+/g, ' ').trim();
          if (textContent) extractedSummary = `Text preview: ${textContent}`;
        } catch {
          // ignore preview error
        }
      }

      const doc: CitizenDocument = {
        id: `doc_${crypto.randomBytes(5).toString('hex')}`,
        userId,
        documentType: documentType.trim(),
        title: title.trim(),
        documentNumberMasked: (documentNumberMasked || 'DOC-SAMPLE-2026').trim(),
        fileName: req.file ? req.file.originalname : `${documentType.trim()}_sample.pdf`,
        storedFileName: req.file ? req.file.filename : undefined,
        mimeType: req.file ? req.file.mimetype : 'application/pdf',
        fileSizeBytes: req.file ? req.file.size : 142500,
        verificationStatus: isExpired
          ? 'expired'
          : isOcrConfirmed
            ? 'ocr_extracted_unverified'
            : 'verified_simulated',
        verificationSource: isOcrConfirmed
          ? 'Citizen-Confirmed OCR Extract (Unverified — Official Check Pending)'
          : (verificationSource || 'Simulated Citizen Document Upload (Demo)').trim(),
        issuedDate: safeIssued,
        expiryDate: safeExpiry,
        lastUpdatedAt: now,
        extractedSummary,
        history: [
          {
            id: `dh_${crypto.randomBytes(4).toString('hex')}`,
            action: isExpired
              ? 'Uploaded (Expired Date Detected)'
              : isOcrConfirmed
                ? 'Scanned via AI OCR & Confirmed by Citizen (Unverified)'
                : 'Uploaded & Verified (Simulated)',
            actorName: profile?.fullName || req.authUser!.name,
            timestamp: now,
            note: req.file
              ? `Uploaded file ${req.file.originalname} (${Math.round(req.file.size / 1024)} KB).`
              : 'Added sample document record to Citizen Passport.',
          },
        ],
      };

      db.citizen_documents.unshift(doc);
      appendAuditLog(db, {
        actorId: userId,
        actorName: req.authUser!.name,
        actorRole: 'citizen',
        action: 'DOCUMENT_UPLOADED',
        entityType: 'citizen_document',
        entityId: doc.id,
        summary: `Added ${doc.title} (${doc.documentType}) to Citizen Passport.`,
      });
      saveDb(db);

      const docs = db.citizen_documents.filter((d) => d.userId === userId);
      res.status(201).json({
        document: doc,
        completeness: profile ? computeProfileCompleteness(profile, docs) : 0,
      });
    },
  );

  router.delete('/passport/documents/:docId', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.userId;
    const idx = db.citizen_documents.findIndex((d) => d.id === req.params.docId && d.userId === userId);
    if (idx === -1) {
      res.status(404).json({ error: 'Document not found in your Citizen Passport.' });
      return;
    }

    const [removed] = db.citizen_documents.splice(idx, 1);
    if (removed.storedFileName) {
      const baseDir = getUploadsDir();
      const targetPath = path.resolve(baseDir, removed.storedFileName);
      if (targetPath.startsWith(baseDir + path.sep) && fs.existsSync(targetPath)) {
        fs.unlinkSync(targetPath);
      }
    }

    appendAuditLog(db, {
      actorId: userId,
      actorName: req.authUser!.name,
      actorRole: 'citizen',
      action: 'DOCUMENT_DELETED',
      entityType: 'citizen_document',
      entityId: removed.id,
      summary: `Removed ${removed.title} from Citizen Passport.`,
    });
    saveDb(db);
    res.json({ deletedId: removed.id });
  });

  router.get('/uploads/:docId', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const doc = db.citizen_documents.find((d) => d.id === req.params.docId);
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    const isOwner = doc.userId === req.authUser!.userId;
    const isStaff = req.authUser!.role === 'officer' || req.authUser!.role === 'admin';
    if (!isOwner && !isStaff) {
      res.status(403).json({ error: 'You are not authorized to access this document.' });
      return;
    }

    if (!doc.storedFileName) {
      // Sample seeded document preview
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.send(
        `CiviNexa AI — Simulated Sample Document Preview\nDocument: ${doc.title}\nType: ${doc.documentType}\nRef: ${doc.documentNumberMasked}\nVerification: ${doc.verificationStatus} (${doc.verificationSource})\nValid Until: ${doc.expiryDate}\nSummary: ${doc.extractedSummary || 'Sample record for prototype workflow.'}\n`,
      );
      return;
    }

    const baseDir = getUploadsDir();
    const resolvedPath = path.resolve(baseDir, doc.storedFileName);
    if (!resolvedPath.startsWith(baseDir + path.sep) || !fs.existsSync(resolvedPath)) {
      res.status(404).json({ error: 'Stored file unavailable.' });
      return;
    }
    res.sendFile(resolvedPath);
  });

  router.post('/passport/consents', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.userId;
    const { serviceId, sharedFields, sharedDocumentTypes, purpose } = req.body as {
      serviceId?: string;
      sharedFields?: string[];
      sharedDocumentTypes?: string[];
      purpose?: string;
    };

    const service = db.government_services.find((s) => s.id === serviceId);
    if (!service) {
      res.status(404).json({ error: 'Selected service not found.' });
      return;
    }

    const now = new Date().toISOString();
    const existing = db.consent_records.find(
      (c) => c.userId === userId && c.serviceId === service.id && !c.revokedAt,
    );

    if (existing) {
      existing.sharedFields = sharedFields || existing.sharedFields;
      existing.sharedDocumentTypes = sharedDocumentTypes || existing.sharedDocumentTypes;
      existing.granted = true;
      existing.grantedAt = now;
      saveDb(db);
      res.json({ consent: existing });
      return;
    }

    const consent: ConsentRecord = {
      id: `con_${crypto.randomBytes(5).toString('hex')}`,
      userId,
      serviceId: service.id,
      serviceName: service.name,
      sharedFields: sharedFields || ['fullName', 'dateOfBirth', 'addressLine', 'educationLevel', 'annualIncome'],
      sharedDocumentTypes: sharedDocumentTypes || ['identity_card', 'educational_certificate', 'income_certificate', 'bank_passbook'],
      granted: true,
      grantedAt: now,
      purpose: purpose || `Consent-based reuse of Citizen Passport records for ${service.name}.`,
    };

    db.consent_records.unshift(consent);
    appendAuditLog(db, {
      actorId: userId,
      actorName: req.authUser!.name,
      actorRole: 'citizen',
      action: 'CONSENT_GRANTED',
      entityType: 'consent_record',
      entityId: consent.id,
      summary: `Granted Citizen Passport data-sharing consent for ${service.name}.`,
    });
    saveDb(db);
    res.status(201).json({ consent });
  });

  router.post('/passport/consents/:id/revoke', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const consent = db.consent_records.find((c) => c.id === req.params.id && c.userId === req.authUser!.userId);
    if (!consent) {
      res.status(404).json({ error: 'Consent record not found.' });
      return;
    }
    consent.granted = false;
    consent.revokedAt = new Date().toISOString();
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: 'citizen',
      action: 'CONSENT_REVOKED',
      entityType: 'consent_record',
      entityId: consent.id,
      summary: `Revoked Citizen Passport consent for ${consent.serviceName}.`,
    });
    saveDb(db);
    res.json({ consent });
  });

  // --- GOVERNMENT SERVICES EXPLORER ---

  router.get('/services', (req, res) => {
    const db = getDb();
    const query = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();

    const services = db.government_services
      .filter((s) => s.isActive)
      .filter((s) => !category || category === 'All' || s.category === category)
      .filter(
        (s) =>
          !query ||
          s.name.toLowerCase().includes(query) ||
          s.description.toLowerCase().includes(query) ||
          s.category.toLowerCase().includes(query) ||
          s.eligibilitySummary.toLowerCase().includes(query),
      )
      .map((s) => ({
        ...s,
        requirements: db.service_requirements.find((r) => r.serviceId === s.id) || null,
      }));

    res.json({
      services,
      categories: db.service_categories,
    });
  });

  router.get('/services/:id', (req, res) => {
    const db = getDb();
    const service = db.government_services.find((s) => s.id === req.params.id);
    if (!service) {
      res.status(404).json({ error: 'Government service not found.' });
      return;
    }
    const requirements = db.service_requirements.find((r) => r.serviceId === service.id) || null;
    res.json({ service, requirements });
  });

  // --- APPLICATIONS & READINESS ENGINE ---

  function attachApplicationDocuments(db: ReturnType<typeof getDb>, app: ApplicationRecord, userId: string) {
    const reqDef = db.service_requirements.find((r) => r.serviceId === app.serviceId);
    const neededTypes = reqDef ? reqDef.requiredDocuments.map((d) => d.documentType) : [];
    const userDocs = db.citizen_documents.filter((d) => d.userId === userId);
    db.application_documents = db.application_documents.filter((ad) => ad.applicationId !== app.id);

    const todayIso = new Date().toISOString().slice(0, 10);
    for (const docType of neededTypes) {
      const matching = userDocs.filter((d) => d.documentType === docType);
      const preferred = matching.find((d) => d.expiryDate >= todayIso) || matching[0];
      if (preferred) {
        db.application_documents.push({
          id: `ad_${crypto.randomBytes(5).toString('hex')}`,
          applicationId: app.id,
          citizenDocumentId: preferred.id,
          documentType: preferred.documentType,
          title: preferred.title,
          verificationStatus: preferred.verificationStatus,
          attachedAt: new Date().toISOString(),
        });
      }
    }
  }

  function runAndStoreReadiness(db: ReturnType<typeof getDb>, app: ApplicationRecord) {
    const profile = db.citizen_profiles.find((p) => p.userId === app.userId);
    const service = db.government_services.find((s) => s.id === app.serviceId);
    const requirements = db.service_requirements.find((r) => r.serviceId === app.serviceId);
    if (!profile || !service || !requirements) return null;

    const docs = db.citizen_documents.filter((d) => d.userId === app.userId);
    const activeConsent = db.consent_records.find(
      (c) => c.userId === app.userId && c.serviceId === app.serviceId && c.granted && !c.revokedAt,
    );

    const report = evaluateApplicationReadiness({
      application: app,
      profile,
      documents: docs,
      service,
      requirements,
      activeConsent,
    });

    db.readiness_reports = db.readiness_reports.filter((r) => r.applicationId !== app.id);
    db.readiness_reports.unshift(report);
    return report;
  }

  router.get('/applications', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.userId;
    const apps = db.applications
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.lastUpdatedAt.localeCompare(a.lastUpdatedAt))
      .map((app) => ({
        ...app,
        readiness: db.readiness_reports.find((r) => r.applicationId === app.id) || null,
        documents: db.application_documents.filter((ad) => ad.applicationId === app.id),
        history: db.application_status_history
          .filter((h) => h.applicationId === app.id)
          .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
        remarks: db.officer_remarks
          .filter((r) => r.applicationId === app.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      }));

    res.json({ applications: apps });
  });

  router.post('/applications', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.userId;
    const profile = db.citizen_profiles.find((p) => p.userId === userId);
    if (!profile) {
      res.status(404).json({ error: 'Citizen Passport profile not found.' });
      return;
    }

    const {
      serviceId,
      grantConsent,
      applicantName,
      declaredAnnualIncome,
      declaredInstitution,
      declaredAcademicPercentage,
      statementOfPurpose,
      bankAccountConfirmed,
    } = req.body as {
      serviceId?: string;
      grantConsent?: boolean;
      applicantName?: string;
      declaredAnnualIncome?: number;
      declaredInstitution?: string;
      declaredAcademicPercentage?: number;
      statementOfPurpose?: string;
      bankAccountConfirmed?: boolean;
    };

    const service = db.government_services.find((s) => s.id === serviceId && s.isActive);
    const reqDef = db.service_requirements.find((r) => r.serviceId === serviceId);
    if (!service || !reqDef) {
      res.status(404).json({ error: 'Selected government service not found.' });
      return;
    }

    const now = new Date().toISOString();
    let consent = db.consent_records.find(
      (c) => c.userId === userId && c.serviceId === service.id && c.granted && !c.revokedAt,
    );

    if (grantConsent && !consent) {
      consent = {
        id: `con_${crypto.randomBytes(5).toString('hex')}`,
        userId,
        serviceId: service.id,
        serviceName: service.name,
        sharedFields: reqDef.mandatoryProfileFields,
        sharedDocumentTypes: reqDef.requiredDocuments.map((d) => d.documentType),
        granted: true,
        grantedAt: now,
        purpose: `Citizen Passport reuse authorized for ${service.name}.`,
      };
      db.consent_records.unshift(consent);
    }

    const assignedOfficer =
      service.category === 'Certificates'
        ? db.users.find((u) => u.id === 'usr_officer2') || db.users.find((u) => u.role === 'officer')
        : db.users.find((u) => u.id === 'usr_officer1') || db.users.find((u) => u.role === 'officer');

    const trackingNum = Math.floor(1000 + Math.random() * 9000);
    const newApp: ApplicationRecord = {
      id: `app_${crypto.randomBytes(5).toString('hex')}`,
      trackingId: `CNX-2026-${trackingNum}`,
      userId,
      serviceId: service.id,
      serviceName: service.name,
      serviceCategory: service.category,
      assignedOfficerId: assignedOfficer?.id || 'usr_officer1',
      assignedOfficerName: assignedOfficer?.name || 'Rajeshwar Rao',
      currentStage: 'readiness_assessment',
      reusedPassportConsentId: consent?.id,
      formData: {
        applicantName: (applicantName || profile.fullName).trim(),
        declaredAnnualIncome:
          declaredAnnualIncome !== undefined ? Number(declaredAnnualIncome) : profile.annualIncome,
        declaredInstitution: (declaredInstitution || profile.institutionName).trim(),
        declaredAcademicPercentage:
          declaredAcademicPercentage !== undefined
            ? Number(declaredAcademicPercentage)
            : profile.academicPercentage,
        statementOfPurpose: (statementOfPurpose || `Application for ${service.name}.`).trim(),
        bankAccountConfirmed: Boolean(bankAccountConfirmed ?? Boolean(profile.bankAccountLast4)),
      },
      lastUpdatedAt: now,
      createdAt: now,
    };

    db.applications.unshift(newApp);
    attachApplicationDocuments(db, newApp, userId);

    db.application_status_history.push(
      {
        id: `ash_${crypto.randomBytes(5).toString('hex')}`,
        applicationId: newApp.id,
        stage: 'application_created',
        label: 'Application Created',
        note: consent
          ? 'Pre-filled from Citizen Passport with explicit citizen consent.'
          : 'Application draft initialized.',
        actorRole: 'citizen',
        actorName: profile.fullName,
        timestamp: now,
      },
      {
        id: `ash_${crypto.randomBytes(5).toString('hex')}`,
        applicationId: newApp.id,
        stage: 'documents_checked',
        label: 'Documents Checked',
        note: 'Cross-checked Citizen Passport vault against service requirements.',
        actorRole: 'system',
        actorName: 'CiviNexa Readiness Engine',
        timestamp: now,
      },
      {
        id: `ash_${crypto.randomBytes(5).toString('hex')}`,
        applicationId: newApp.id,
        stage: 'readiness_assessment',
        label: 'Readiness Assessment',
        note: 'Deterministic eligibility & completeness check executed.',
        actorRole: 'system',
        actorName: 'CiviNexa Readiness Engine',
        timestamp: now,
      },
    );

    const readiness = runAndStoreReadiness(db, newApp);

    appendAuditLog(db, {
      actorId: userId,
      actorName: profile.fullName,
      actorRole: 'citizen',
      action: 'APPLICATION_CREATED',
      entityType: 'application',
      entityId: newApp.id,
      summary: `Created ${newApp.trackingId} for ${service.name} (Readiness: ${readiness?.completenessPercentage ?? 0}%).`,
    });
    saveDb(db);

    res.status(201).json({
      application: newApp,
      readiness,
      documents: db.application_documents.filter((ad) => ad.applicationId === newApp.id),
      history: db.application_status_history.filter((h) => h.applicationId === newApp.id),
    });
  });

  router.put('/applications/:id', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const app = db.applications.find((a) => a.id === req.params.id && a.userId === req.authUser!.userId);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const {
      applicantName,
      declaredAnnualIncome,
      declaredInstitution,
      declaredAcademicPercentage,
      statementOfPurpose,
      bankAccountConfirmed,
      grantConsent,
    } = req.body as Partial<ApplicationRecord['formData']> & { grantConsent?: boolean };

    if (applicantName !== undefined) app.formData.applicantName = String(applicantName).trim();
    if (declaredAnnualIncome !== undefined) app.formData.declaredAnnualIncome = Number(declaredAnnualIncome);
    if (declaredInstitution !== undefined) app.formData.declaredInstitution = String(declaredInstitution).trim();
    if (declaredAcademicPercentage !== undefined) {
      app.formData.declaredAcademicPercentage = Number(declaredAcademicPercentage);
    }
    if (statementOfPurpose !== undefined) app.formData.statementOfPurpose = String(statementOfPurpose).trim();
    if (bankAccountConfirmed !== undefined) app.formData.bankAccountConfirmed = Boolean(bankAccountConfirmed);

    if (grantConsent) {
      const reqDef = db.service_requirements.find((r) => r.serviceId === app.serviceId);
      let consent = db.consent_records.find(
        (c) => c.userId === app.userId && c.serviceId === app.serviceId && c.granted && !c.revokedAt,
      );
      if (!consent) {
        consent = {
          id: `con_${crypto.randomBytes(5).toString('hex')}`,
          userId: app.userId,
          serviceId: app.serviceId,
          serviceName: app.serviceName,
          sharedFields: reqDef?.mandatoryProfileFields || [],
          sharedDocumentTypes: reqDef?.requiredDocuments.map((d) => d.documentType) || [],
          granted: true,
          grantedAt: new Date().toISOString(),
          purpose: `Consent authorized for ${app.serviceName}.`,
        };
        db.consent_records.unshift(consent);
      }
      app.reusedPassportConsentId = consent.id;
    }

    app.lastUpdatedAt = new Date().toISOString();
    attachApplicationDocuments(db, app, app.userId);
    const readiness = runAndStoreReadiness(db, app);
    saveDb(db);

    res.json({
      application: app,
      readiness,
      documents: db.application_documents.filter((ad) => ad.applicationId === app.id),
    });
  });

  router.post('/applications/:id/readiness', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const app = db.applications.find((a) => a.id === req.params.id && a.userId === req.authUser!.userId);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    app.lastUpdatedAt = new Date().toISOString();
    attachApplicationDocuments(db, app, app.userId);
    const readiness = runAndStoreReadiness(db, app);

    db.application_status_history.push({
      id: `ash_${crypto.randomBytes(5).toString('hex')}`,
      applicationId: app.id,
      stage: 'readiness_assessment',
      label: 'Readiness Re-checked',
      note: readiness?.isReady
        ? '100% completeness verified. Application is ready for submission.'
        : `Readiness at ${readiness?.completenessPercentage ?? 0}%. Action required before submission.`,
      actorRole: 'system',
      actorName: 'CiviNexa Readiness Engine',
      timestamp: new Date().toISOString(),
    });
    saveDb(db);

    res.json({
      application: app,
      readiness,
      documents: db.application_documents.filter((ad) => ad.applicationId === app.id),
    });
  });

  router.post('/applications/:id/submit', requireAuth, requireRole('citizen'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const app = db.applications.find((a) => a.id === req.params.id && a.userId === req.authUser!.userId);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    attachApplicationDocuments(db, app, app.userId);
    const readiness = runAndStoreReadiness(db, app);
    if (!readiness || !readiness.isReady) {
      res.status(400).json({
        error: 'Your application is not ready yet. Resolve all missing or invalid items before submitting.',
        readiness,
      });
      return;
    }

    const now = new Date().toISOString();
    const isResubmission = app.currentStage === 'correction_required';
    app.currentStage = 'submitted';
    app.requiredCitizenAction = undefined;
    app.submittedAt = app.submittedAt || now;
    app.lastUpdatedAt = now;

    db.application_status_history.push({
      id: `ash_${crypto.randomBytes(5).toString('hex')}`,
      applicationId: app.id,
      stage: 'submitted',
      label: isResubmission ? 'Resubmitted Successfully' : 'Submitted Successfully',
      note: `Application ${app.trackingId} submitted with 100% Readiness Report for Officer Review.`,
      actorRole: 'citizen',
      actorName: req.authUser!.name,
      timestamp: now,
    });

    db.notifications.unshift(
      {
        id: `notif_${crypto.randomBytes(5).toString('hex')}`,
        userId: app.userId,
        category: 'application_status',
        title: `Application ${app.trackingId} Submitted`,
        message: `Your application for ${app.serviceName} has been routed to Officer ${app.assignedOfficerName}.`,
        relatedApplicationId: app.id,
        actionRoute: `/applications/${app.id}/tracker`,
        isRead: false,
        createdAt: now,
      },
      {
        id: `notif_${crypto.randomBytes(5).toString('hex')}`,
        userId: app.assignedOfficerId,
        category: 'application_status',
        title: `New Submission Ready for Review: ${app.trackingId}`,
        message: `${req.authUser!.name} submitted ${app.serviceName} (100% Readiness Verified).`,
        relatedApplicationId: app.id,
        actionRoute: `/officer/review/${app.id}`,
        isRead: false,
        createdAt: now,
      },
    );

    appendAuditLog(db, {
      actorId: app.userId,
      actorName: req.authUser!.name,
      actorRole: 'citizen',
      action: 'APPLICATION_SUBMITTED',
      entityType: 'application',
      entityId: app.id,
      summary: `Submitted ${app.trackingId} (${app.serviceName}) to Officer ${app.assignedOfficerName}.`,
    });
    saveDb(db);

    res.json({
      application: app,
      readiness,
      history: db.application_status_history.filter((h) => h.applicationId === app.id),
    });
  });

  router.get('/applications/track/:trackingId', authenticateOptional, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const code = String(req.params.trackingId || '').trim().toUpperCase();
    const app = db.applications.find((a) => a.trackingId.toUpperCase() === code || a.id === req.params.trackingId);
    if (!app) {
      res.status(404).json({ error: `No application found matching "${req.params.trackingId}".` });
      return;
    }

    const isAuthorizedDetail =
      req.authUser &&
      (req.authUser.userId === app.userId || req.authUser.role === 'officer' || req.authUser.role === 'admin');

    const history = db.application_status_history
      .filter((h) => h.applicationId === app.id)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const remarks = db.officer_remarks
      .filter((r) => r.applicationId === app.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const readiness = db.readiness_reports.find((r) => r.applicationId === app.id) || null;

    res.json({
      application: isAuthorizedDetail
        ? app
        : {
            id: app.id,
            trackingId: app.trackingId,
            serviceName: app.serviceName,
            serviceCategory: app.serviceCategory,
            currentStage: app.currentStage,
            assignedOfficerName: app.assignedOfficerName,
            requiredCitizenAction: app.requiredCitizenAction,
            submittedAt: app.submittedAt,
            lastUpdatedAt: app.lastUpdatedAt,
            createdAt: app.createdAt,
          },
      history,
      remarks: remarks.map((r) => ({
        id: r.id,
        officerName: r.officerName,
        decisionType: r.decisionType,
        remark: r.remark,
        requiredAction: r.requiredAction,
        createdAt: r.createdAt,
      })),
      readinessSummary: readiness
        ? {
            completenessPercentage: readiness.completenessPercentage,
            isReady: readiness.isReady,
            headline: readiness.headline,
          }
        : null,
    });
  });

  router.get('/applications/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const app = db.applications.find((a) => a.id === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const isOwner = app.userId === req.authUser!.userId;
    const isStaff = req.authUser!.role === 'officer' || req.authUser!.role === 'admin';
    if (!isOwner && !isStaff) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    res.json({
      application: app,
      readiness: db.readiness_reports.find((r) => r.applicationId === app.id) || null,
      documents: db.application_documents.filter((ad) => ad.applicationId === app.id),
      history: db.application_status_history
        .filter((h) => h.applicationId === app.id)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
      remarks: db.officer_remarks
        .filter((r) => r.applicationId === app.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  });

  // --- CIVINEXA AI ASSISTANT ---

  router.post('/assistant/chat', authenticateOptional, async (req: AuthenticatedRequest, res) => {
    const { message, language, history } = req.body as {
      message?: string;
      language?: 'en' | 'te';
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    };

    if (!message || message.trim().length === 0) {
      res.status(400).json({ error: 'Please enter a question for CiviNexa Assistant.' });
      return;
    }

    const db = getDb();
    let citizenSummary: string | undefined;
    let latestReadiness = null;

    if (req.authUser && req.authUser.role === 'citizen') {
      const profile = db.citizen_profiles.find((p) => p.userId === req.authUser!.userId);
      const docs = db.citizen_documents.filter((d) => d.userId === req.authUser!.userId);
      const userApps = db.applications.filter((a) => a.userId === req.authUser!.userId);
      if (profile) {
        citizenSummary = `Citizen: ${profile.fullName}, Education: ${profile.educationLevel || 'Not set'}, Academic Score: ${profile.academicPercentage}%, Annual Income: ₹${profile.annualIncome.toLocaleString('en-IN')}, Saved Documents: ${docs.map((d) => `${d.title} (${d.verificationStatus})`).join(', ') || 'None'}, Active Applications: ${userApps.map((a) => `${a.trackingId} (${a.currentStage})`).join(', ') || 'None'}.`;
      }
      if (userApps.length > 0) {
        latestReadiness = db.readiness_reports.find((r) => r.applicationId === userApps[0].id) || null;
      }
    }

    try {
      const result = await generateAssistantReply({
        message: message.trim(),
        language: language === 'te' ? 'te' : 'en',
        history: Array.isArray(history) ? history : [],
        services: db.government_services,
        requirements: db.service_requirements,
        citizenSummary,
        latestReadiness,
      });

      const recommendedServices = db.government_services.filter((s) =>
        result.recommendedServiceIds.includes(s.id),
      );

      res.json({
        reply: result.reply,
        source: result.source,
        disclaimer: result.disclaimer,
        recommendedServices,
      });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unable to reach Gemini AI service.';
      res.status(502).json({ error: `AI Assistant error: ${errMsg}` });
    }
  });

  // --- GOVERNMENT OFFICER PORTAL ---

  router.get('/officer/dashboard', requireAuth, requireRole('officer', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const statusFilter = String(req.query.status || '').trim();
    const serviceFilter = String(req.query.serviceId || '').trim();
    const search = String(req.query.q || '').trim().toLowerCase();

    const submittedApps = db.applications.filter((a) =>
      ['submitted', 'officer_review', 'correction_required', 'final_decision_approved', 'final_decision_rejected'].includes(
        a.currentStage,
      ),
    );

    const enriched = submittedApps
      .map((app) => {
        const profile = db.citizen_profiles.find((p) => p.userId === app.userId);
        const readiness = db.readiness_reports.find((r) => r.applicationId === app.id) || null;
        return {
          ...app,
          citizenName: profile?.fullName || app.formData.applicantName,
          citizenDistrict: profile?.district || 'N/A',
          readinessCompleteness: readiness?.completenessPercentage ?? 0,
          readinessReady: readiness?.isReady ?? false,
        };
      })
      .filter((a) => !statusFilter || statusFilter === 'all' || a.currentStage === statusFilter)
      .filter((a) => !serviceFilter || serviceFilter === 'all' || a.serviceId === serviceFilter)
      .filter(
        (a) =>
          !search ||
          a.trackingId.toLowerCase().includes(search) ||
          a.citizenName.toLowerCase().includes(search) ||
          a.serviceName.toLowerCase().includes(search),
      )
      .sort((a, b) => b.lastUpdatedAt.localeCompare(a.lastUpdatedAt));

    const stats = {
      totalApplications: submittedApps.length,
      pendingSubmission: submittedApps.filter((a) => a.currentStage === 'submitted').length,
      inOfficerReview: submittedApps.filter((a) => a.currentStage === 'officer_review').length,
      correctionRequired: submittedApps.filter((a) => a.currentStage === 'correction_required').length,
      completed: submittedApps.filter(
        (a) => a.currentStage === 'final_decision_approved' || a.currentStage === 'final_decision_rejected',
      ).length,
    };

    const byCategory = db.service_categories.map((cat) => ({
      category: cat.name,
      count: submittedApps.filter((a) => a.serviceCategory === cat.name).length,
    }));

    const byStatus = [
      { label: 'Submitted', value: stats.pendingSubmission },
      { label: 'Officer Review', value: stats.inOfficerReview },
      { label: 'Correction Required', value: stats.correctionRequired },
      {
        label: 'Approved (Demo)',
        value: submittedApps.filter((a) => a.currentStage === 'final_decision_approved').length,
      },
      {
        label: 'Rejected (Demo)',
        value: submittedApps.filter((a) => a.currentStage === 'final_decision_rejected').length,
      },
    ];

    res.json({
      stats,
      charts: { byCategory, byStatus },
      applications: enriched,
      services: db.government_services,
    });
  });

  router.get('/officer/applications/:id', requireAuth, requireRole('officer', 'admin'), async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const app = db.applications.find((a) => a.id === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const profile = db.citizen_profiles.find((p) => p.userId === app.userId);
    const consent = db.consent_records.find((c) => c.id === app.reusedPassportConsentId);
    const docs = db.application_documents.filter((ad) => ad.applicationId === app.id);
    const citizenDocs = db.citizen_documents.filter((d) =>
      docs.some((ad) => ad.citizenDocumentId === d.id),
    );
    const readiness = db.readiness_reports.find((r) => r.applicationId === app.id) || null;
    const history = db.application_status_history
      .filter((h) => h.applicationId === app.id)
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const remarks = db.officer_remarks
      .filter((r) => r.applicationId === app.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    let aiOfficerBrief: { summary: string; source: 'gemini' | 'demo_fallback' } | null = null;
    if (readiness) {
      aiOfficerBrief = await generateOfficerReadinessBrief({
        serviceName: app.serviceName,
        applicantName: profile?.fullName || app.formData.applicantName,
        readiness,
      });
    }

    res.json({
      application: app,
      citizenProfile: profile
        ? {
            passportCode: profile.passportCode,
            fullName: profile.fullName,
            dateOfBirth: profile.dateOfBirth,
            district: profile.district,
            state: profile.state,
            educationLevel: profile.educationLevel,
            institutionName: profile.institutionName,
            academicPercentage: profile.academicPercentage,
            annualIncome: profile.annualIncome,
            bankName: profile.bankName,
            bankAccountLast4: profile.bankAccountLast4,
            bankIfsc: profile.bankIfsc,
          }
        : null,
      consentGranted: Boolean(consent?.granted && !consent.revokedAt),
      documents: citizenDocs,
      readiness,
      aiOfficerBrief,
      history,
      remarks,
    });
  });

  router.post('/officer/applications/:id/action', requireAuth, requireRole('officer', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const app = db.applications.find((a) => a.id === req.params.id);
    if (!app) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const { action, remark, requiredAction } = req.body as {
      action?: 'start_review' | 'request_correction' | 'approve_demo' | 'reject_demo' | 'add_remark';
      remark?: string;
      requiredAction?: string;
    };

    if (!action || !remark || remark.trim().length < 3) {
      res.status(400).json({ error: 'Please select a decision action and enter officer remarks.' });
      return;
    }

    const now = new Date().toISOString();
    let newStage: ApplicationStage = app.currentStage;
    let stageLabel = 'Officer Remark Added';
    let decisionType: 'note' | 'correction_requested' | 'approved_demo' | 'rejected_demo' = 'note';

    if (action === 'start_review') {
      newStage = 'officer_review';
      stageLabel = 'Officer Review';
    } else if (action === 'request_correction') {
      newStage = 'correction_required';
      stageLabel = 'Correction Required';
      decisionType = 'correction_requested';
      app.requiredCitizenAction = (requiredAction || remark).trim();
    } else if (action === 'approve_demo') {
      newStage = 'final_decision_approved';
      stageLabel = 'Final Decision Recorded (Demo Approved)';
      decisionType = 'approved_demo';
      app.requiredCitizenAction = undefined;
    } else if (action === 'reject_demo') {
      newStage = 'final_decision_rejected';
      stageLabel = 'Final Decision Recorded (Demo Rejected)';
      decisionType = 'rejected_demo';
      app.requiredCitizenAction = undefined;
    }

    app.currentStage = newStage;
    app.lastUpdatedAt = now;

    db.officer_remarks.unshift({
      id: `rem_${crypto.randomBytes(5).toString('hex')}`,
      applicationId: app.id,
      officerId: req.authUser!.userId,
      officerName: req.authUser!.name,
      decisionType,
      remark: remark.trim(),
      requiredAction: requiredAction?.trim(),
      createdAt: now,
    });

    db.application_status_history.push({
      id: `ash_${crypto.randomBytes(5).toString('hex')}`,
      applicationId: app.id,
      stage: newStage,
      label: stageLabel,
      note: remark.trim(),
      actorRole: req.authUser!.role,
      actorName: req.authUser!.name,
      timestamp: now,
    });

    db.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: app.userId,
      category: action === 'request_correction' ? 'correction_required' : 'application_status',
      title: `${app.trackingId}: ${stageLabel}`,
      message: remark.trim(),
      relatedApplicationId: app.id,
      actionRoute: `/applications/${app.id}/tracker`,
      isRead: false,
      createdAt: now,
    });

    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: `OFFICER_${action.toUpperCase()}`,
      entityType: 'application',
      entityId: app.id,
      summary: `${req.authUser!.name} recorded ${stageLabel} on ${app.trackingId}.`,
    });
    saveDb(db);

    res.json({
      application: app,
      history: db.application_status_history
        .filter((h) => h.applicationId === app.id)
        .sort((a, b) => a.timestamp.localeCompare(b.timestamp)),
      remarks: db.officer_remarks.filter((r) => r.applicationId === app.id),
    });
  });

  // --- ADMINISTRATOR PORTAL ---

  router.get('/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    const db = getDb();
    res.json({
      stats: {
        totalUsers: db.users.length,
        citizens: db.users.filter((u) => u.role === 'citizen').length,
        officers: db.users.filter((u) => u.role === 'officer').length,
        activeServices: db.government_services.filter((s) => s.isActive).length,
        totalServices: db.government_services.length,
        totalApplications: db.applications.length,
        auditEvents: db.audit_logs.length,
      },
      users: db.users.map(sanitizeUser),
      services: db.government_services,
      categories: db.service_categories,
      auditLogs: db.audit_logs.slice(0, 60),
    });
  });

  router.post('/admin/services', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const {
      name,
      code,
      category,
      department,
      description,
      eligibilitySummary,
      estimatedProcessingInfo,
      maxAnnualIncome,
      minAcademicPercentage,
    } = req.body as {
      name?: string;
      code?: string;
      category?: GovernmentService['category'];
      department?: string;
      description?: string;
      eligibilitySummary?: string;
      estimatedProcessingInfo?: string;
      maxAnnualIncome?: number;
      minAcademicPercentage?: number;
    };

    if (!name || !category || !description) {
      res.status(400).json({ error: 'Service name, category, and description are required.' });
      return;
    }

    const serviceId = `srv_${crypto.randomBytes(5).toString('hex')}`;
    const now = new Date().toISOString();
    const newService: GovernmentService = {
      id: serviceId,
      code: (code || `SMP-${Math.floor(100 + Math.random() * 900)}`).trim(),
      name: `${name.trim()} (Sample)`,
      category,
      department: (department || 'Sample Civic Administration Cell').trim(),
      description: description.trim(),
      eligibilitySummary: (eligibilitySummary || 'Sample Eligibility: Citizen Passport identity verification required.').trim(),
      procedureSteps: [
        'Authorize Citizen Passport data reuse.',
        'Attach required sample documents and run Readiness Engine.',
        'Submit for human officer review.',
      ],
      estimatedProcessingInfo: (estimatedProcessingInfo || 'Sample Demo SLA: 5–7 working days').trim(),
      isSampleData: true,
      isActive: true,
      createdAt: now,
    };

    const newReq: ServiceRequirement = {
      id: `req_${crypto.randomBytes(5).toString('hex')}`,
      serviceId,
      mandatoryProfileFields: ['fullName', 'dateOfBirth', 'phone', 'addressLine', 'district'],
      requiredDocuments: [
        {
          documentType: 'identity_card',
          label: 'Citizen Identity Card (Sample)',
          reason: 'Confirms applicant identity.',
          mustBeUnexpired: true,
        },
      ],
      eligibilityRules: {
        ...(maxAnnualIncome ? { maxAnnualIncome: Number(maxAnnualIncome) } : {}),
        ...(minAcademicPercentage ? { minAcademicPercentage: Number(minAcademicPercentage) } : {}),
      },
    };

    db.government_services.unshift(newService);
    db.service_requirements.unshift(newReq);
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: 'admin',
      action: 'SERVICE_CREATED',
      entityType: 'government_service',
      entityId: newService.id,
      summary: `Created sample service "${newService.name}" under ${newService.category}.`,
    });
    saveDb(db);
    res.status(201).json({ service: newService });
  });

  router.patch('/admin/services/:id/toggle', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const service = db.government_services.find((s) => s.id === req.params.id);
    if (!service) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    service.isActive = !service.isActive;
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: 'admin',
      action: 'SERVICE_TOGGLED',
      entityType: 'government_service',
      entityId: service.id,
      summary: `${service.isActive ? 'Activated' : 'Deactivated'} service "${service.name}".`,
    });
    saveDb(db);
    res.json({ service });
  });

  router.post('/admin/officers', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { name, email, password, department } = req.body as {
      name?: string;
      email?: string;
      password?: string;
      department?: string;
    };

    if (!name || !email || !password || password.length < 6) {
      res.status(400).json({ error: 'Name, email, and password (min 6 chars) are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const officer = {
      id: `usr_${crypto.randomBytes(5).toString('hex')}`,
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: 'officer' as const,
      department: (department || 'Civic Review Cell (Sample)').trim(),
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    db.users.push(officer);
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: 'admin',
      action: 'OFFICER_CREATED',
      entityType: 'user',
      entityId: officer.id,
      summary: `Created officer account for ${officer.name}.`,
    });
    saveDb(db);
    res.status(201).json({ officer: sanitizeUser(officer) });
  });

  router.patch('/admin/users/:id/toggle', requireAuth, requireRole('admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    user.isActive = !user.isActive;
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: 'admin',
      action: 'USER_STATUS_TOGGLED',
      entityType: 'user',
      entityId: user.id,
      summary: `${user.isActive ? 'Enabled' : 'Disabled'} ${user.role} account ${user.email}.`,
    });
    saveDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // --- SMART NOTIFICATION CENTER ---

  router.get('/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const category = String(req.query.category || '').trim();
    const items =
      req.authUser!.role === 'citizen'
        ? syncSmartNotificationsForUser(db, req.authUser!.userId)
        : db.notifications
            .filter((n) => n.userId === req.authUser!.userId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const filtered = category && category !== 'all' ? items.filter((n) => n.category === category) : items;
    res.json({
      notifications: filtered,
      unreadCount: items.filter((n) => !n.isRead).length,
    });
  });

  router.post('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const item = db.notifications.find((n) => n.id === req.params.id && n.userId === req.authUser!.userId);
    if (!item) {
      res.status(404).json({ error: 'Notification not found.' });
      return;
    }
    item.isRead = !item.isRead;
    saveDb(db);
    res.json({ notification: item });
  });

  router.post('/notifications/mark-all-read', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    for (const n of db.notifications) {
      if (n.userId === req.authUser!.userId) {
        n.isRead = true;
      }
    }
    saveDb(db);
    res.json({ ok: true });
  });

  // --- AI DOCUMENT SCANNER (OCR) ---

  router.post(
    '/documents/scan',
    requireAuth,
    requireRole('citizen'),
    memoryScanUpload.single('file'),
    async (req: AuthenticatedRequest, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a PDF, JPG, PNG, or TXT document to scan.' });
        return;
      }

      const expectedDocType = String(req.body?.expectedDocType || 'income_certificate').trim();
      const db = getDb();

      try {
        const result = await extractDocumentWithOcr({
          buffer: req.file.buffer,
          mimeType: req.file.mimetype,
          fileName: req.file.originalname,
          expectedDocType,
        });

        appendAuditLog(db, {
          actorId: req.authUser!.userId,
          actorName: req.authUser!.name,
          actorRole: 'citizen',
          action: 'DOCUMENT_OCR_SCANNED',
          entityType: 'citizen_document',
          entityId: expectedDocType,
          summary: `Scanned ${req.file.originalname} via ${result.source} for citizen confirmation.`,
        });
        saveDb(db);

        res.json({
          ...result,
          fileName: req.file.originalname,
          mimeType: req.file.mimetype,
          fileSizeBytes: req.file.size,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Document text extraction failed.';
        res.status(422).json({ error: msg });
      }
    },
  );

  // --- SMART SCHEME RECOMMENDATION ---

  router.get('/recommendations', authenticateOptional, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    let profile = null;
    let documents: CitizenDocument[] = [];
    if (req.authUser && req.authUser.role === 'citizen') {
      profile = db.citizen_profiles.find((p) => p.userId === req.authUser!.userId) || null;
      documents = db.citizen_documents.filter((d) => d.userId === req.authUser!.userId);
    }

    const recommendations = recommendSchemesForCitizen({
      input: {},
      profile,
      documents,
      services: db.government_services,
      requirements: db.service_requirements,
    });

    res.json({
      recommendations,
      usedProfilePassport: Boolean(profile),
    });
  });

  router.post('/recommendations', authenticateOptional, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    let profile = null;
    let documents: CitizenDocument[] = [];
    if (req.authUser && req.authUser.role === 'citizen') {
      profile = db.citizen_profiles.find((p) => p.userId === req.authUser!.userId) || null;
      documents = db.citizen_documents.filter((d) => d.userId === req.authUser!.userId);
    }

    const body = req.body as CitizenRecommendationInput;
    const recommendations = recommendSchemesForCitizen({
      input: {
        ...(body.age !== undefined ? { age: Number(body.age) } : {}),
        ...(body.annualIncome !== undefined ? { annualIncome: Number(body.annualIncome) } : {}),
        ...(body.academicPercentage !== undefined ? { academicPercentage: Number(body.academicPercentage) } : {}),
        ...(body.isStudent !== undefined ? { isStudent: Boolean(body.isStudent) } : {}),
        ...(body.occupation !== undefined ? { occupation: String(body.occupation) } : {}),
      },
      profile,
      documents,
      services: db.government_services,
      requirements: db.service_requirements,
    });

    res.json({
      recommendations,
      usedProfilePassport: Boolean(profile && body.annualIncome === undefined && body.age === undefined),
    });
  });

  // --- GOVERNMENT ANALYTICS (REAL DATABASE RECORDS) ---

  router.get('/analytics/government', requireAuth, requireRole('officer', 'admin'), (_req, res) => {
    const db = getDb();
    res.json(computeRealGovernmentAnalytics(db));
  });

  // --- CITIZEN FEEDBACK ---

  router.get('/feedback', authenticateOptional, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const list = [...(db.citizen_feedback || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (req.authUser && (req.authUser.role === 'officer' || req.authUser.role === 'admin')) {
      res.json({ feedback: list });
      return;
    }

    if (req.authUser && req.authUser.role === 'citizen') {
      res.json({
        feedback: list.filter((f) => f.userId === req.authUser!.userId),
        communitySummary: {
          totalCount: list.length,
          averageRating:
            list.length > 0 ? Number((list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(1)) : 0,
        },
      });
      return;
    }

    res.json({
      feedback: list.slice(0, 8),
      communitySummary: {
        totalCount: list.length,
        averageRating:
          list.length > 0 ? Number((list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(1)) : 0,
      },
    });
  });

  router.post('/feedback', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { serviceId, feedbackType, rating, subject, message } = req.body as {
      serviceId?: string;
      feedbackType?: 'rating' | 'suggestion' | 'issue_report';
      rating?: number;
      subject?: string;
      message?: string;
    };

    const parsedRating = Number(rating);
    if (!subject || subject.trim().length < 3 || !message || message.trim().length < 5) {
      res.status(400).json({ error: 'Please provide a subject and detailed feedback message.' });
      return;
    }
    if (Number.isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      res.status(400).json({ error: 'Please provide a service rating between 1 and 5.' });
      return;
    }

    const service = serviceId ? db.government_services.find((s) => s.id === serviceId) : undefined;
    const entry: CitizenFeedbackRecord = {
      id: `fb_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.authUser!.userId,
      userName: req.authUser!.name,
      serviceId: service?.id,
      serviceName: service?.name,
      feedbackType:
        feedbackType === 'suggestion' || feedbackType === 'issue_report' ? feedbackType : 'rating',
      rating: Math.round(parsedRating),
      subject: subject.trim(),
      message: message.trim(),
      status: 'received',
      createdAt: new Date().toISOString(),
    };

    db.citizen_feedback.unshift(entry);
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'FEEDBACK_SUBMITTED',
      entityType: 'citizen_feedback',
      entityId: entry.id,
      summary: `Submitted ${entry.feedbackType} (${entry.rating}/5) on ${service?.name || 'CiviNexa AI'}.`,
    });
    saveDb(db);
    res.status(201).json({ feedback: entry });
  });

  router.patch('/feedback/:id/review', requireAuth, requireRole('officer', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const entry = db.citizen_feedback.find((f) => f.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    entry.status = 'reviewed';
    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'FEEDBACK_REVIEWED',
      entityType: 'citizen_feedback',
      entityId: entry.id,
      summary: `Marked citizen feedback "${entry.subject}" as reviewed.`,
    });
    saveDb(db);
    res.json({ feedback: entry });
  });

  // --- AI GRIEVANCE REDRESSAL ---

  router.get('/grievances', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const statusFilter = String(req.query.status || '').trim();
    const list = [...(db.grievances || [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

    if (req.authUser!.role === 'officer' || req.authUser!.role === 'admin') {
      const filtered = statusFilter && statusFilter !== 'all'
        ? list.filter((g) => g.status === statusFilter)
        : list;
      res.json({ grievances: filtered });
      return;
    }

    res.json({ grievances: list.filter((g) => g.userId === req.authUser!.userId) });
  });

  router.get('/grievances/track/:trackingId', authenticateOptional, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const code = String(req.params.trackingId || '').trim().toUpperCase();
    const item = (db.grievances || []).find((g) => g.trackingId.toUpperCase() === code || g.id === req.params.trackingId);
    if (!item) {
      res.status(404).json({ error: `No grievance found matching "${req.params.trackingId}".` });
      return;
    }

    const canViewFull =
      req.authUser &&
      (req.authUser.userId === item.userId || req.authUser.role === 'officer' || req.authUser.role === 'admin');

    res.json({
      grievance: canViewFull
        ? item
        : {
            id: item.id,
            trackingId: item.trackingId,
            subject: item.subject,
            aiCategory: item.aiCategory,
            routedDepartment: item.routedDepartment,
            priority: item.priority,
            status: item.status,
            timeline: item.timeline,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt,
          },
    });
  });

  router.post('/grievances', requireAuth, async (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { subject, description, language, relatedApplicationTrackingId } = req.body as {
      subject?: string;
      description?: string;
      language?: 'en' | 'te';
      relatedApplicationTrackingId?: string;
    };

    if (!subject || subject.trim().length < 4 || !description || description.trim().length < 10) {
      res.status(400).json({ error: 'Please provide a grievance subject (min 4 chars) and detailed description (min 10 chars).' });
      return;
    }

    const lang = language === 'te' ? 'te' : 'en';
    const analysis = await analyzeAndCategorizeGrievance({
      subject: subject.trim(),
      description: description.trim(),
      language: lang,
    });

    const now = new Date().toISOString();
    const trackingId = `GRV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const record: GrievanceRecord = {
      id: `grv_${crypto.randomBytes(5).toString('hex')}`,
      trackingId,
      userId: req.authUser!.userId,
      citizenName: req.authUser!.name,
      language: lang,
      subject: subject.trim(),
      description: description.trim(),
      relatedApplicationTrackingId: relatedApplicationTrackingId?.trim() || undefined,
      aiCategory: analysis.category,
      aiSummary: analysis.aiSummary,
      routedDepartment: analysis.routedDepartment,
      priority: analysis.priority,
      aiSource: analysis.source,
      status: 'categorized_routed',
      timeline: [
        {
          id: `gt_${crypto.randomBytes(4).toString('hex')}`,
          status: 'submitted',
          label: 'Grievance Submitted',
          note: `Submitted in ${lang === 'te' ? 'Telugu (తెలుగు)' : 'English'}.`,
          actorName: req.authUser!.name,
          timestamp: now,
        },
        {
          id: `gt_${crypto.randomBytes(4).toString('hex')}`,
          status: 'categorized_routed',
          label: 'AI Categorized & Routed',
          note: `Categorized under ${analysis.category} (${analysis.priority}) and routed to ${analysis.routedDepartment}.`,
          actorName: 'CiviNexa Grievance Router',
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    db.grievances.unshift(record);
    db.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.authUser!.userId,
      category: 'grievance_update',
      title: `Grievance Registered: ${trackingId}`,
      message: analysis.citizenAck,
      actionRoute: '/grievances',
      isRead: false,
      createdAt: now,
    });

    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'GRIEVANCE_SUBMITTED',
      entityType: 'grievance',
      entityId: record.id,
      summary: `Filed grievance ${trackingId} -> routed to ${record.routedDepartment}.`,
    });
    saveDb(db);

    res.status(201).json({
      grievance: record,
      citizenAck: analysis.citizenAck,
    });
  });

  router.patch('/grievances/:id/status', requireAuth, requireRole('officer', 'admin'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const item = (db.grievances || []).find((g) => g.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Grievance not found.' });
      return;
    }

    const { status, routedDepartment, resolutionNote } = req.body as {
      status?: GrievanceStatus;
      routedDepartment?: string;
      resolutionNote?: string;
    };

    const allowedStatuses: GrievanceStatus[] = ['categorized_routed', 'in_review', 'resolved_demo', 'closed_demo'];
    if (!status || !allowedStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid grievance status.' });
      return;
    }

    const now = new Date().toISOString();
    item.status = status;
    if (routedDepartment?.trim()) item.routedDepartment = routedDepartment.trim();
    if (resolutionNote?.trim()) item.officerResolutionNote = resolutionNote.trim();
    item.updatedAt = now;

    const statusLabelMap: Record<GrievanceStatus, string> = {
      submitted: 'Submitted',
      categorized_routed: 'Categorized & Routed',
      in_review: 'In Officer Review',
      resolved_demo: 'Resolved (Demo)',
      closed_demo: 'Closed (Demo)',
    };

    item.timeline.push({
      id: `gt_${crypto.randomBytes(4).toString('hex')}`,
      status,
      label: statusLabelMap[status],
      note: resolutionNote?.trim() || `Status updated to ${statusLabelMap[status]} under ${item.routedDepartment}.`,
      actorName: req.authUser!.name,
      timestamp: now,
    });

    db.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: item.userId,
      category: 'grievance_update',
      title: `Grievance ${item.trackingId}: ${statusLabelMap[status]}`,
      message: resolutionNote?.trim() || `Officer ${req.authUser!.name} updated your grievance status.`,
      actionRoute: '/grievances',
      isRead: false,
      createdAt: now,
    });

    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'GRIEVANCE_UPDATED',
      entityType: 'grievance',
      entityId: item.id,
      summary: `Updated ${item.trackingId} to ${statusLabelMap[status]}.`,
    });
    saveDb(db);
    res.json({ grievance: item });
  });

  // --- SMART APPOINTMENT BOOKING ---

  const APPOINTMENT_DEPARTMENTS = [
    'District Revenue & Civic Certificates Unit (Sample)',
    'Directorate of Higher Education & Student Welfare (Sample)',
    'Urban Student Mobility Authority (Sample)',
    'Department of Labour & Employment Guidance (Sample)',
    'Social Welfare & Citizen Support Cell (Sample)',
  ];

  const DAILY_DEMO_SLOTS = [
    '09:30 AM - 10:00 AM',
    '10:30 AM - 11:00 AM',
    '11:30 AM - 12:00 PM',
    '02:00 PM - 02:30 PM',
    '03:30 PM - 04:00 PM',
    '04:30 PM - 05:00 PM',
  ];

  router.get('/appointments/slots', (req, res) => {
    const db = getDb();
    const department = String(req.query.department || APPOINTMENT_DEPARTMENTS[0]).trim();
    const dateStr = String(req.query.date || new Date(Date.now() + 86400000).toISOString().slice(0, 10)).trim();

    const bookedSlots = new Set(
      (db.appointments || [])
        .filter((a) => a.department === department && a.appointmentDate === dateStr && a.status !== 'cancelled')
        .map((a) => a.timeSlot),
    );

    res.json({
      departments: APPOINTMENT_DEPARTMENTS,
      date: dateStr,
      department,
      slots: DAILY_DEMO_SLOTS.map((timeSlot) => ({
        timeSlot,
        available: !bookedSlots.has(timeSlot),
      })),
    });
  });

  router.get('/appointments', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const list = [...(db.appointments || [])].sort((a, b) =>
      `${a.appointmentDate} ${a.timeSlot}`.localeCompare(`${b.appointmentDate} ${b.timeSlot}`),
    );
    if (req.authUser!.role === 'officer' || req.authUser!.role === 'admin') {
      res.json({ appointments: list, departments: APPOINTMENT_DEPARTMENTS });
      return;
    }
    res.json({
      appointments: list.filter((a) => a.userId === req.authUser!.userId),
      departments: APPOINTMENT_DEPARTMENTS,
    });
  });

  router.post('/appointments', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { department, serviceId, appointmentDate, timeSlot, purpose } = req.body as {
      department?: string;
      serviceId?: string;
      appointmentDate?: string;
      timeSlot?: string;
      purpose?: string;
    };

    if (!department || !appointmentDate || !timeSlot || !purpose || purpose.trim().length < 5) {
      res.status(400).json({ error: 'Department, date, time slot, and appointment purpose are required.' });
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      res.status(400).json({ error: 'Please select a valid appointment date (YYYY-MM-DD).' });
      return;
    }

    const conflict = (db.appointments || []).some(
      (a) =>
        a.department === department &&
        a.appointmentDate === appointmentDate &&
        a.timeSlot === timeSlot &&
        a.status !== 'cancelled',
    );
    if (conflict) {
      res.status(409).json({ error: 'This demo appointment slot is already booked. Please pick another slot.' });
      return;
    }

    const linkedService = serviceId ? db.government_services.find((s) => s.id === serviceId) : undefined;
    const now = new Date().toISOString();
    const bookingCode = `APT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const record: AppointmentRecord = {
      id: `apt_${crypto.randomBytes(5).toString('hex')}`,
      bookingCode,
      userId: req.authUser!.userId,
      citizenName: req.authUser!.name,
      department,
      serviceId: linkedService?.id,
      serviceName: linkedService?.name,
      appointmentDate,
      timeSlot,
      purpose: purpose.trim(),
      status: 'confirmed',
      reminderMessage: `Demo reminder: Arrive 15 mins before ${timeSlot} with your Citizen Passport ID.`,
      createdAt: now,
      updatedAt: now,
    };

    db.appointments.unshift(record);
    db.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: req.authUser!.userId,
      category: 'appointment_reminder',
      title: `Appointment Confirmed: ${bookingCode}`,
      message: `${department} on ${appointmentDate} (${timeSlot}).`,
      actionRoute: '/appointments',
      dedupeKey: `apt_${record.id}_${appointmentDate}_${timeSlot}`,
      isRead: false,
      createdAt: now,
    });

    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'APPOINTMENT_BOOKED',
      entityType: 'appointment',
      entityId: record.id,
      summary: `Booked ${bookingCode} at ${department} for ${appointmentDate} (${timeSlot}).`,
    });
    saveDb(db);
    res.status(201).json({ appointment: record });
  });

  router.patch('/appointments/:id/reschedule', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const apt = (db.appointments || []).find((a) => a.id === req.params.id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment booking not found.' });
      return;
    }
    const isOwner = apt.userId === req.authUser!.userId;
    const isStaff = req.authUser!.role === 'officer' || req.authUser!.role === 'admin';
    if (!isOwner && !isStaff) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const { appointmentDate, timeSlot } = req.body as { appointmentDate?: string; timeSlot?: string };
    if (!appointmentDate || !timeSlot || !/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)) {
      res.status(400).json({ error: 'Valid new date and time slot are required.' });
      return;
    }

    const conflict = (db.appointments || []).some(
      (a) =>
        a.id !== apt.id &&
        a.department === apt.department &&
        a.appointmentDate === appointmentDate &&
        a.timeSlot === timeSlot &&
        a.status !== 'cancelled',
    );
    if (conflict) {
      res.status(409).json({ error: 'Selected slot is already booked. Choose an available time slot.' });
      return;
    }

    const now = new Date().toISOString();
    apt.appointmentDate = appointmentDate;
    apt.timeSlot = timeSlot;
    apt.status = 'rescheduled';
    apt.reminderMessage = `Rescheduled reminder: New slot on ${appointmentDate} at ${timeSlot}.`;
    apt.updatedAt = now;

    db.notifications.unshift({
      id: `notif_${crypto.randomBytes(5).toString('hex')}`,
      userId: apt.userId,
      category: 'appointment_reminder',
      title: `Appointment Rescheduled: ${apt.bookingCode}`,
      message: `Moved to ${appointmentDate} (${timeSlot}) at ${apt.department}.`,
      actionRoute: '/appointments',
      isRead: false,
      createdAt: now,
    });

    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'APPOINTMENT_RESCHEDULED',
      entityType: 'appointment',
      entityId: apt.id,
      summary: `Rescheduled ${apt.bookingCode} to ${appointmentDate} (${timeSlot}).`,
    });
    saveDb(db);
    res.json({ appointment: apt });
  });

  router.post('/appointments/:id/cancel', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const apt = (db.appointments || []).find((a) => a.id === req.params.id);
    if (!apt) {
      res.status(404).json({ error: 'Appointment booking not found.' });
      return;
    }
    const isOwner = apt.userId === req.authUser!.userId;
    const isStaff = req.authUser!.role === 'officer' || req.authUser!.role === 'admin';
    if (!isOwner && !isStaff) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const now = new Date().toISOString();
    apt.status = 'cancelled';
    apt.reminderMessage = 'Appointment cancelled; slot released.';
    apt.updatedAt = now;

    appendAuditLog(db, {
      actorId: req.authUser!.userId,
      actorName: req.authUser!.name,
      actorRole: req.authUser!.role,
      action: 'APPOINTMENT_CANCELLED',
      entityType: 'appointment',
      entityId: apt.id,
      summary: `Cancelled ${apt.bookingCode} (${apt.appointmentDate} ${apt.timeSlot}).`,
    });
    saveDb(db);
    res.json({ appointment: apt });
  });

  // --- GOVERNMENT KNOWLEDGE HUB ---

  router.get('/knowledge', (req, res) => {
    const db = getDb();
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();

    const articles = (db.knowledge_articles || [])
      .filter((a) => !category || category === 'All' || a.category === category)
      .filter((a) => {
        if (!q) return true;
        const hay = `${a.title} ${a.summary} ${a.department} ${a.sourceDocumentTitle} ${a.sourceReferenceCode} ${a.guidelines.join(' ')} ${a.faqs.map((f) => `${f.question} ${f.answer}`).join(' ')}`.toLowerCase();
        return hay.includes(q);
      });

    res.json({
      articles,
      categories: ['All', ...Array.from(new Set((db.knowledge_articles || []).map((a) => a.category)))],
    });
  });

  router.post('/knowledge/ask', async (req, res) => {
    const { question, language } = req.body as { question?: string; language?: 'en' | 'te' };
    if (!question || question.trim().length < 3) {
      res.status(400).json({ error: 'Please enter a specific question to search the Knowledge Hub.' });
      return;
    }

    const db = getDb();
    const result = await answerKnowledgeHubQuery({
      question: question.trim(),
      language: language === 'te' ? 'te' : 'en',
      articles: db.knowledge_articles || [],
      services: db.government_services,
    });
    res.json(result);
  });

  return router;
}
