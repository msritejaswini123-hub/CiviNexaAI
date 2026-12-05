import { AuthProvider, useAuth } from './context/AuthContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { Layout } from './components/Layout';
import { LandingPage } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { ContactHelpPage } from './pages/ContactHelpPage';
import {
  AdminLoginPage,
  CitizenLoginPage,
  CitizenRegisterPage,
  OfficerLoginPage,
} from './pages/AuthPages';
import { CitizenDashboardPage } from './pages/CitizenDashboardPage';
import { CitizenPassportPage } from './pages/CitizenPassportPage';
import { ServicesExplorerPage } from './pages/ServicesExplorerPage';
import { ApplicationFormPage } from './pages/ApplicationFormPage';
import { ReadinessReportPage } from './pages/ReadinessReportPage';
import { AssistantPage } from './pages/AssistantPage';
import { TrackerPage } from './pages/TrackerPage';
import { OfficerDashboardPage, OfficerReviewPage } from './pages/OfficerPortalPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { NotificationsCenterPage } from './pages/NotificationsCenterPage';
import { SmartGuidancePage } from './pages/SmartGuidancePage';
import { GovernmentAnalyticsPage } from './pages/GovernmentAnalyticsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { GrievanceRedressalPage } from './pages/GrievanceRedressalPage';
import { AppointmentBookingPage } from './pages/AppointmentBookingPage';
import { KnowledgeHubPage } from './pages/KnowledgeHubPage';
import { ImpactSimulatorPage } from './pages/ImpactSimulatorPage';

function RouteViewport() {
  const { currentPath, user } = useAuth();

  // Public Pages
  if (currentPath === '/' || currentPath === '') return <LandingPage />;
  if (currentPath === '/about') return <AboutPage />;
  if (currentPath === '/contact') return <ContactHelpPage />;
  if (currentPath === '/services') return <ServicesExplorerPage />;
  if (currentPath === '/assistant') return <AssistantPage />;
  if (currentPath === '/tracker') return <TrackerPage />;
  if (currentPath === '/knowledge') return <KnowledgeHubPage />;
  if (currentPath === '/simulator') return <ImpactSimulatorPage />;
  if (currentPath === '/grievances') return <GrievanceRedressalPage />;
  if (currentPath === '/appointments') return <AppointmentBookingPage />;
  if (currentPath === '/feedback') return <FeedbackPage />;
  if (currentPath === '/guidance') return <SmartGuidancePage />;
  if (currentPath.startsWith('/guidance/')) {
    const serviceId = currentPath.replace('/guidance/', '').split('/')[0];
    return <SmartGuidancePage initialServiceId={serviceId} />;
  }

  // Auth Pages
  if (currentPath === '/citizen/register') return <CitizenRegisterPage />;
  if (currentPath === '/citizen/login') return <CitizenLoginPage />;
  if (currentPath === '/officer/login') return <OfficerLoginPage />;
  if (currentPath === '/admin/login') return <AdminLoginPage />;

  // Protected Citizen Routes
  if (currentPath === '/citizen/dashboard') {
    if (!user || user.role !== 'citizen') return <CitizenLoginPage />;
    return <CitizenDashboardPage />;
  }
  if (currentPath === '/citizen/passport') {
    if (!user || user.role !== 'citizen') return <CitizenLoginPage />;
    return <CitizenPassportPage />;
  }
  if (currentPath === '/citizen/notifications') {
    if (!user || user.role !== 'citizen') return <CitizenLoginPage />;
    return <NotificationsCenterPage />;
  }
  if (currentPath.startsWith('/apply/')) {
    if (!user || user.role !== 'citizen') return <CitizenLoginPage />;
    const serviceId = currentPath.replace('/apply/', '').split('/')[0];
    return <ApplicationFormPage serviceId={serviceId} />;
  }
  if (currentPath.startsWith('/applications/')) {
    const parts = currentPath.split('/').filter(Boolean); // ['applications', id, 'readiness'|'tracker']
    const appId = parts[1];
    const subPage = parts[2];
    if (subPage === 'readiness') {
      if (!user || user.role !== 'citizen') return <CitizenLoginPage />;
      return <ReadinessReportPage applicationId={appId} />;
    }
    if (subPage === 'tracker') {
      return <TrackerPage initialApplicationId={appId} />;
    }
  }

  // Protected Officer Routes
  if (currentPath === '/officer/dashboard') {
    if (!user || (user.role !== 'officer' && user.role !== 'admin')) return <OfficerLoginPage />;
    return <OfficerDashboardPage />;
  }
  if (currentPath === '/officer/analytics') {
    if (!user || (user.role !== 'officer' && user.role !== 'admin')) return <OfficerLoginPage />;
    return <GovernmentAnalyticsPage />;
  }
  if (currentPath.startsWith('/officer/review/')) {
    if (!user || (user.role !== 'officer' && user.role !== 'admin')) return <OfficerLoginPage />;
    const appId = currentPath.replace('/officer/review/', '').split('/')[0];
    return <OfficerReviewPage applicationId={appId} />;
  }

  // Protected Administrator Route
  if (currentPath === '/admin/dashboard') {
    if (!user || user.role !== 'admin') return <AdminLoginPage />;
    return <AdminDashboardPage />;
  }

  return <LandingPage />;
}

export default function App() {
  return (
    <AccessibilityProvider>
      <AuthProvider>
        <Layout>
          <RouteViewport />
        </Layout>
      </AuthProvider>
    </AccessibilityProvider>
  );
}
