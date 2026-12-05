import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  CalendarClock,
  Compass,
  Eye,
  FileCheck2,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAccessibility } from '../context/AccessibilityContext';
import { AccessibilityDrawer } from './AccessibilityDrawer';

const DEMO_WALKTHROUGH_STEPS = [
  {
    step: '01',
    title: 'Explore Ravi’s Citizen Passport',
    detail: 'Sign in as Ravi Kumar (sample citizen) and inspect his saved identity, academic, bank records, and AI Document OCR Scanner.',
    actionLabel: 'Sign In as Ravi',
    persona: 'ravi' as const,
    route: '/citizen/passport',
  },
  {
    step: '02',
    title: 'Follow CiviNexa Smart Guidance',
    detail: 'Walk through the step-by-step guided journey from eligibility discovery and Passport consent to readiness check.',
    actionLabel: 'Open Smart Guidance',
    route: '/guidance/srv_scholarship',
  },
  {
    step: '03',
    title: 'Check Smart Notifications & Appointments',
    detail: 'Inspect expiry alerts, missing doc reminders, or book/reschedule a demo verification slot.',
    actionLabel: 'Notifications',
    route: '/citizen/notifications',
  },
  {
    step: '04',
    title: 'Test Grievance Redressal & Knowledge Hub',
    detail: 'File a bilingual grievance for AI categorization/routing or ask the Knowledge Hub a grounded FAQ.',
    actionLabel: 'Grievances',
    route: '/grievances',
  },
  {
    step: '05',
    title: 'Compare Workflow in Impact Simulator',
    detail: 'Run configurable manual vs. CiviNexa workflow simulations showing data-entry and checking workload.',
    actionLabel: 'Impact Simulator',
    route: '/simulator',
  },
  {
    step: '06',
    title: 'Officer Review & Government Analytics',
    detail: 'Sign in as Officer Rajeshwar Rao to review submissions, triage grievances, and inspect real DB analytics.',
    actionLabel: 'Sign In as Officer',
    persona: 'officer' as const,
    route: '/officer/dashboard',
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, currentPath, navigate, logout, demoSignIn, resetDemoState, unreadNotifications } = useAuth();
  const { t, setDrawerOpen, language } = useAccessibility();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoDrawerOpen, setDemoDrawerOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoMessage, setDemoMessage] = useState('');

  const isWorkspaceRoute =
    (currentPath.startsWith('/citizen/') && !currentPath.startsWith('/citizen/login') && !currentPath.startsWith('/citizen/register')) ||
    (currentPath.startsWith('/officer/') && !currentPath.startsWith('/officer/login')) ||
    (currentPath.startsWith('/admin/') && !currentPath.startsWith('/admin/login')) ||
    currentPath.startsWith('/apply/') ||
    currentPath.startsWith('/applications/') ||
    (Boolean(user) &&
      (currentPath.startsWith('/guidance') ||
        currentPath.startsWith('/grievances') ||
        currentPath.startsWith('/appointments') ||
        currentPath.startsWith('/feedback')));

  const handleWalkthroughAction = async (item: (typeof DEMO_WALKTHROUGH_STEPS)[number]) => {
    setDemoBusy(true);
    setDemoMessage('');
    try {
      if (item.persona) {
        await demoSignIn(item.persona);
      }
      navigate(item.route);
      setDemoDrawerOpen(false);
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Unable to switch demo session.');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleResetDemo = async () => {
    setDemoBusy(true);
    setDemoMessage('');
    try {
      if (!user) {
        await demoSignIn('ravi');
      }
      await resetDemoState();
      setDemoMessage('Demo workflow reset to Ravi Kumar initial state.');
    } catch (err) {
      setDemoMessage(err instanceof Error ? err.message : 'Could not reset demo state.');
    } finally {
      setDemoBusy(false);
    }
  };

  const portalDestination = user
    ? user.role === 'officer'
      ? '/officer/dashboard'
      : user.role === 'admin'
        ? '/admin/dashboard'
        : '/citizen/dashboard'
    : '/citizen/login';

  const workspaceNav =
    user?.role === 'officer'
      ? [
          { label: 'Officer Dashboard', path: '/officer/dashboard', icon: LayoutDashboard },
          { label: t('ws.analytics'), path: '/officer/analytics', icon: BarChart3 },
          { label: t('ws.grievances'), path: '/grievances', icon: ShieldAlert },
          { label: t('ws.appointments'), path: '/appointments', icon: CalendarClock },
          { label: t('ws.knowledge'), path: '/knowledge', icon: BookOpen },
          { label: 'Services Catalog', path: '/services', icon: Compass },
          { label: t('ws.simulator'), path: '/simulator', icon: Activity },
          { label: t('ws.feedback'), path: '/feedback', icon: MessageSquarePlus },
        ]
      : user?.role === 'admin'
        ? [
            { label: 'Admin Console', path: '/admin/dashboard', icon: ShieldCheck },
            { label: 'Officer Queue', path: '/officer/dashboard', icon: LayoutDashboard },
            { label: t('ws.analytics'), path: '/officer/analytics', icon: BarChart3 },
            { label: t('ws.grievances'), path: '/grievances', icon: ShieldAlert },
            { label: t('ws.appointments'), path: '/appointments', icon: CalendarClock },
            { label: t('ws.knowledge'), path: '/knowledge', icon: BookOpen },
            { label: t('ws.simulator'), path: '/simulator', icon: Activity },
            { label: 'Help & Governance', path: '/contact', icon: HelpCircle },
          ]
        : [
            { label: t('ws.dashboard'), path: '/citizen/dashboard', icon: LayoutDashboard },
            { label: t('ws.passport'), path: '/citizen/passport', icon: UserCheck },
            { label: t('ws.notifications'), path: '/citizen/notifications', icon: Bell },
            { label: t('ws.guidance'), path: '/guidance', icon: Sparkles },
            { label: 'Services Explorer', path: '/services', icon: Compass },
            { label: t('ws.grievances'), path: '/grievances', icon: ShieldAlert },
            { label: t('ws.appointments'), path: '/appointments', icon: CalendarClock },
            { label: t('ws.knowledge'), path: '/knowledge', icon: BookOpen },
            { label: 'CiviNexa Assistant', path: '/assistant', icon: Bot },
            { label: 'Journey Tracker', path: '/tracker', icon: FileCheck2 },
            { label: t('ws.simulator'), path: '/simulator', icon: Activity },
            { label: t('ws.feedback'), path: '/feedback', icon: MessageSquarePlus },
          ];

  const getBreadcrumb = () => {
    if (currentPath.startsWith('/citizen/passport')) return 'Citizen Portal / CiviNexa Citizen Passport';
    if (currentPath.startsWith('/citizen/notifications')) return 'Citizen Portal / Smart Notification Center';
    if (currentPath.startsWith('/citizen/dashboard')) return 'Citizen Portal / Overview';
    if (currentPath.startsWith('/guidance')) return 'Citizen Portal / CiviNexa Smart Guidance';
    if (currentPath.startsWith('/grievances')) return 'Civic Workspace / AI Grievance Redressal';
    if (currentPath.startsWith('/appointments')) return 'Civic Workspace / Smart Appointment Booking';
    if (currentPath.startsWith('/knowledge')) return 'Civic Workspace / Government Knowledge Hub';
    if (currentPath.startsWith('/simulator')) return 'Civic Workspace / CiviNexa Impact Simulator';
    if (currentPath.startsWith('/feedback')) return 'Civic Workspace / Citizen Feedback';
    if (currentPath.startsWith('/officer/analytics')) return 'Officer Portal / Government Analytics';
    if (currentPath.startsWith('/apply/')) return 'Citizen Portal / Service Application';
    if (currentPath.includes('/readiness')) return 'Citizen Portal / Application Readiness Report';
    if (currentPath.startsWith('/officer/review/')) return 'Officer Portal / Application Review';
    if (currentPath.startsWith('/officer/dashboard')) return 'Officer Portal / Administration Queue';
    if (currentPath.startsWith('/admin/dashboard')) return 'Administrator Portal / Platform Governance';
    return 'CiviNexa AI Workspace';
  };

  if (isWorkspaceRoute && user) {
    return (
      <div className="min-h-screen flex bg-[#F4F7FA] text-[#1C2738]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#101C35] text-white shrink-0">
          <div className="h-16 px-6 flex items-center border-b border-white/10">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 text-left cursor-pointer"
            >
              CiviNexa AI
            </button>
          </div>

          <div className="px-4 py-4 border-b border-white/10">
            <div className="text-xs text-slate-300">Signed in as</div>
            <div className="mt-1 text-sm font-semibold text-white truncate">{user.name}</div>
            <div className="text-xs text-[#12B8A6] capitalize">
              {user.role === 'citizen' ? 'Citizen Portal' : user.role === 'officer' ? 'Government Officer' : 'Administrator'}
            </div>
          </div>

          <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
            {workspaceNav.map((item) => {
              const Icon = item.icon;
              const active =
                currentPath === item.path ||
                (item.path === '/guidance' && currentPath.startsWith('/guidance'));
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#12B8A6]/15 text-[#12B8A6]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.path === '/citizen/notifications' && unreadNotifications > 0 && (
                    <span className="font-mono text-[11px] font-bold text-[#E6B85C] tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-white/10 space-y-1.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-4 h-4 text-[#12B8A6] shrink-0" />
              <span>{language === 'te' ? 'యాక్సెసిబిలిటీ / EN' : 'Accessibility & తెలుగు'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDemoDrawerOpen(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4 text-[#E6B85C] shrink-0" />
              <span>Hackathon Demo Guide</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Mobile Sidebar Overlay */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#101C35]/60" onClick={() => setMobileOpen(false)} />
            <aside className="relative w-64 max-w-full bg-[#101C35] text-white flex flex-col z-10">
              <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
                <span className="text-lg font-bold tracking-tight">CiviNexa AI</span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                {workspaceNav.map((item) => {
                  const Icon = item.icon;
                  const active = currentPath === item.path;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        navigate(item.path);
                        setMobileOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active ? 'bg-[#12B8A6]/15 text-[#12B8A6]' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-white/10 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setDrawerOpen(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 text-white cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#12B8A6]" />
                  <span>Accessibility &amp; తెలుగు</span>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Workspace Main */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium text-slate-600 truncate">{getBreadcrumb()}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {user.role === 'citizen' && (
                <button
                  type="button"
                  onClick={() => navigate('/citizen/notifications')}
                  className="text-xs font-medium text-[#0D8A7C] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {unreadNotifications > 0
                    ? `${unreadNotifications} unread alert${unreadNotifications > 1 ? 's' : ''}`
                    : 'Notifications'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open accessibility and language settings"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-[#101C35] hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5 text-[#0D8A7C]" />
                <span>{language === 'te' ? 'తెలుగు' : 'A11y'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#101C35] text-white hover:bg-[#1a2b4d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Services
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
        </div>

        <AccessibilityDrawer />
        {demoDrawerOpen && (
          <DemoWalkthroughDrawer
            onClose={() => setDemoDrawerOpen(false)}
            onAction={handleWalkthroughAction}
            onReset={handleResetDemo}
            busy={demoBusy}
            message={demoMessage}
          />
        )}
      </div>
    );
  }

  // Public Top Bar (Strict 3-Zone Contract: Brand Wordmark — 5 Nav Links — 1 Primary Action)
  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-[#1C2738]">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xl font-bold tracking-tight text-[#101C35] whitespace-nowrap shrink-0 cursor-pointer"
          >
            CiviNexa AI
          </button>

          {/* Zone 2: 5 single-line text links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => navigate('/services')}
              className={`whitespace-nowrap shrink-0 hover:text-[#101C35] hover:underline underline-offset-4 transition-colors cursor-pointer ${
                currentPath === '/services' ? 'text-[#101C35] font-semibold' : ''
              }`}
            >
              {t('nav.services')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/assistant')}
              className={`whitespace-nowrap shrink-0 hover:text-[#101C35] hover:underline underline-offset-4 transition-colors cursor-pointer ${
                currentPath === '/assistant' ? 'text-[#101C35] font-semibold' : ''
              }`}
            >
              {t('nav.assistant')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/tracker')}
              className={`whitespace-nowrap shrink-0 hover:text-[#101C35] hover:underline underline-offset-4 transition-colors cursor-pointer ${
                currentPath.startsWith('/tracker') ? 'text-[#101C35] font-semibold' : ''
              }`}
            >
              {t('nav.tracker')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/about')}
              className={`whitespace-nowrap shrink-0 hover:text-[#101C35] hover:underline underline-offset-4 transition-colors cursor-pointer ${
                currentPath === '/about' ? 'text-[#101C35] font-semibold' : ''
              }`}
            >
              {t('nav.about')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className={`whitespace-nowrap shrink-0 hover:text-[#101C35] hover:underline underline-offset-4 transition-colors cursor-pointer ${
                currentPath === '/contact' ? 'text-[#101C35] font-semibold' : ''
              }`}
            >
              {t('nav.help')}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate(portalDestination)}
              className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#101C35] text-white hover:bg-[#1a2b4d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {user ? t('nav.openPortal') : t('nav.portal')}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Public Menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
            {[
              { label: 'Government Services', path: '/services' },
              { label: 'CiviNexa Smart Guidance', path: '/guidance' },
              { label: 'Government Knowledge Hub', path: '/knowledge' },
              { label: 'AI Grievance Redressal', path: '/grievances' },
              { label: 'Smart Appointment Booking', path: '/appointments' },
              { label: 'CiviNexa Impact Simulator', path: '/simulator' },
              { label: 'CiviNexa AI Assistant', path: '/assistant' },
              { label: 'Application Tracker', path: '/tracker' },
              { label: 'Citizen Feedback', path: '/feedback' },
              { label: 'Officer Portal', path: '/officer/login' },
              { label: 'Administrator Portal', path: '/admin/login' },
            ].map((link) => (
              <button
                key={link.path}
                type="button"
                onClick={() => {
                  navigate(link.path);
                  setMobileOpen(false);
                }}
                className="block w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setDrawerOpen(true);
              }}
              className="block w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-[#0D8A7C] hover:bg-slate-50 cursor-pointer"
            >
              Accessibility &amp; తెలుగు Options
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#101C35] text-slate-300 border-t border-slate-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <div className="text-lg font-bold text-white">CiviNexa AI</div>
            <p className="text-sm text-slate-300 max-w-md leading-relaxed">
              The Next Era of Civic Intelligence. Verify Once. Apply Smartly. Govern Efficiently.
            </p>
            <p className="text-xs text-slate-400 max-w-lg">
              Prototype notice: Citizen records, simulated verifications, appointments, and sample schemes are fictional demo data for workflow evaluation. No live Aadhaar, DigiLocker, or official government registry connections are active.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#12B8A6]" />
                <span>Accessibility, Text Size &amp; తెలుగు</span>
              </button>
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <div className="font-semibold text-white">Citizen Modules</div>
            <button type="button" onClick={() => navigate('/guidance')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              CiviNexa Smart Guidance
            </button>
            <button type="button" onClick={() => navigate('/services')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Services Explorer
            </button>
            <button type="button" onClick={() => navigate('/knowledge')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Government Knowledge Hub
            </button>
            <button type="button" onClick={() => navigate('/grievances')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              AI Grievance Redressal
            </button>
            <button type="button" onClick={() => navigate('/appointments')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Smart Appointment Booking
            </button>
            <button type="button" onClick={() => navigate('/feedback')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Citizen Feedback
            </button>
          </div>

          <div className="space-y-2 text-sm">
            <div className="font-semibold text-white">Administration &amp; Tools</div>
            <button type="button" onClick={() => navigate('/simulator')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              CiviNexa Impact Simulator
            </button>
            <button type="button" onClick={() => navigate('/tracker')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Journey Tracker
            </button>
            <button type="button" onClick={() => navigate('/officer/login')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Officer Portal Login
            </button>
            <button type="button" onClick={() => navigate('/admin/login')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Administrator Portal
            </button>
            <button type="button" onClick={() => navigate('/citizen/login')} className="block text-left text-slate-300 hover:text-white cursor-pointer">
              Citizen Login
            </button>
            <button
              type="button"
              onClick={() => setDemoDrawerOpen(true)}
              className="block text-left text-[#E6B85C] hover:underline cursor-pointer"
            >
              Open Hackathon Demo Guide
            </button>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>CiviNexa AI · Human-Supervised Civic Intelligence Prototype</span>
            <span>English &amp; తెలుగు Supported</span>
          </div>
        </div>
      </footer>

      <AccessibilityDrawer />
      {demoDrawerOpen && (
        <DemoWalkthroughDrawer
          onClose={() => setDemoDrawerOpen(false)}
          onAction={handleWalkthroughAction}
          onReset={handleResetDemo}
          busy={demoBusy}
          message={demoMessage}
        />
      )}
    </div>
  );
}

function DemoWalkthroughDrawer({
  onClose,
  onAction,
  onReset,
  busy,
  message,
}: {
  onClose: () => void;
  onAction: (step: (typeof DEMO_WALKTHROUGH_STEPS)[number]) => void;
  onReset: () => void;
  busy: boolean;
  message: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-[#101C35]/50" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-white h-full overflow-y-auto border-l border-slate-200 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-lg font-bold text-[#101C35]">Hackathon Demo Walkthrough</h2>
              <p className="text-xs text-slate-500 mt-0.5">Guided end-to-end story featuring Ravi Kumar (Sample Citizen)</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close demo guide"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {message && (
            <div className="mt-4 p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs text-[#0D8A7C] font-medium">
              {message}
            </div>
          )}

          <div className="mt-5 space-y-4">
            {DEMO_WALKTHROUGH_STEPS.map((item) => (
              <div key={item.step} className="p-4 rounded-xl border border-slate-200 bg-[#F4F7FA]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#0D8A7C]">Step {item.step}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onAction(item)}
                    className="px-3 py-1.5 rounded-lg bg-[#101C35] text-white text-xs font-semibold hover:bg-[#1a2b4d] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    {item.actionLabel}
                  </button>
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#101C35]">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-5 mt-6 border-t border-slate-200">
          <button
            type="button"
            disabled={busy}
            onClick={onReset}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#101C35] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Ravi Demo Scenario</span>
          </button>
        </div>
      </div>
    </div>
  );
}
