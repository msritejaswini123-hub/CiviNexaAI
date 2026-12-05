# CiviNexa AI

**The Next Era of Civic Intelligence** — *Verify Once. Apply Smartly. Govern Efficiently.*

CiviNexa AI is an integrated citizen service coordination and intelligent government administration prototype connecting citizens, reusable digital Citizen Passports, deterministic readiness checks, multilingual AI guidance, and human-supervised officer workflows.

---

## Core Modules

1. **CiviNexa Citizen Passport**: Reusable, consent-governed citizen profile storing personal, educational, income, occupation, address, and bank details alongside a private document vault with expiry tracking, simulated verification metadata, and document history.
2. **Intelligent Application Readiness Engine**: Deterministic rule engine checking mandatory profile fields, required documents, expiry dates, income/academic eligibility limits, consent, and cross-field consistency—generating a step-by-step correction checklist before submission.
3. **CiviNexa AI Assistant**: Multilingual conversational assistant supporting **English** and **Telugu (తెలుగు)** with optional browser voice input and text-to-speech, powered server-side by `@google/genai` (`gemini-4-hydrogen`) with clearly labeled demo fallback when no API key is configured.
4. **Smart Application Journey Tracker**: Unique `CNX-2026-XXXX` tracking IDs with a 7-stage visual timeline, officer remarks, required citizen actions, and chronological audit history.
5. **Smart Government Officer & Administrator Portals**: Role-based officer queue with analytics charts, AI-assisted readiness briefs, human decision recording (`Request Correction`, `Demo Approval`, `Demo Rejection`), service catalog management, and system audit logs.

---

## Project Structure

```text
├── server.ts                  # Express + Vite middleware server (port 3000)
├── server/
│   ├── types.ts               # Relational data schemas (13 tables)
│   ├── auth.ts                # scrypt password hashing, HMAC Bearer tokens, RBAC
│   ├── db.ts                  # Persistent JSON store + Ravi Kumar demo seed data
│   ├── readiness.ts           # Deterministic Application Readiness Engine
│   ├── ai.ts                  # Server-side @google/genai assistant & officer brief
│   └── routes.ts              # REST APIs for Auth, Passport, Services, Tracker, Officer, Admin
├── src/
│   ├── App.tsx                # 16-page SPA router & role-based route guards
│   ├── types.ts               # Shared frontend TypeScript models
│   ├── lib/api.ts             # Fetch client attaching in-memory Bearer token
│   ├── context/AuthContext.tsx# In-memory session state & navigation
│   ├── components/Layout.tsx  # 3-zone public top bar, workspace sidebar, demo guide
│   └── pages/                 # All 16 pages across Public, Citizen, Officer, Admin portals
├── .env.example               # Environment variable template
└── package.json
```

---

## Local Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (optional for Demo Mode; set `GEMINI_API_KEY` for live Gemini responses and `ADMIN_DEMO_PASSCODE` if desired):
   ```bash
   cp .env.example .env
   ```
3. Start development server on port `3000`:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

---

## End-to-End Hackathon Demonstration (Ravi Kumar)

1. Open **Citizen Login** (`/citizen/login`) and select **Continue as Ravi Kumar** (sample citizen account).
2. Inspect Ravi's **Citizen Passport** (`/citizen/passport`): notice Identity, Bonafide Marksheet, and Bank Passbook are present, while the **Household Income Certificate** is initially missing.
3. Open **CiviNexa Assistant** (`/assistant`) and ask *"How can I apply for a scholarship?"* in English or Telugu.
4. Click **Apply** on **State Merit-cum-Means Scholarship (Sample Scheme)** (`/apply/srv_scholarship`), review consent-based Citizen Passport pre-fill, and click **Save Draft & Run Readiness Engine**.
5. The **Readiness Report** flags: *"Your application is not ready yet."* and lists the missing **Official Household Income Certificate**.
6. Use **Quick-Fix Missing Document** right inside the Readiness Report (or Citizen Passport) to upload the sample Income Certificate—Readiness jumps to **100%**.
7. Click **Submit Application** to generate Ravi's unique `CNX-2026-XXXX` tracking ID.
8. Open **Officer Login** (`/officer/login`) -> **Demo Sign-In: Officer Rajeshwar Rao**, inspect Ravi's submission in the **Officer Dashboard**, review the AI-assisted brief and attached documents, and record a human decision or correction request.
9. Return to **Application Journey Tracker** (`/tracker`) to verify Ravi's updated milestone and officer remarks.

---

## Responsible AI & Prototype Notice

- All citizen profiles, simulated verification statuses, sample schemes, and demo decisions are fictional data for prototype demonstration.
- CiviNexa AI does not claim real Aadhaar, DigiLocker, or official government database integration.
- AI never approves or rejects applications or invents eligibility criteria; deterministic rules enforce checks and human officers hold final authority.
