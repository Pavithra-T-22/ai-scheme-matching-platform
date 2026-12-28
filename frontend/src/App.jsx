import { BrowserRouter, Route, Routes } from 'react-router-dom';
import RequireAdmin from './components/auth/RequireAdmin.jsx';
import RequireAuth from './components/auth/RequireAuth.jsx';
import AdminDocumentsLayout from './components/layout/AdminDocumentsLayout.jsx';
import AdminLayout from './components/layout/AdminLayout.jsx';
import BeneficiaryLayout from './components/layout/BeneficiaryLayout.jsx';
import ScrollManager from './components/layout/ScrollManager.jsx';
import SiteLayout from './components/layout/SiteLayout.jsx';
import { AppPreferencesProvider } from './context/AppPreferencesContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import AdminApplicationDetailPage from './pages/admin/AdminApplicationDetailPage.jsx';
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage.jsx';
import AdminDocumentsPage from './pages/admin/AdminDocumentsPage.jsx';
import AdminOverviewPage from './pages/admin/AdminOverviewPage.jsx';
import ManageEligibilityRulesPage from './pages/admin/ManageEligibilityRulesPage.jsx';
import ManagePartnersPage from './pages/admin/ManagePartnersPage.jsx';
import ManageSchemesPage from './pages/admin/ManageSchemesPage.jsx';
import VerifiedSourcesPage from './pages/admin/VerifiedSourcesPage.jsx';
import AllSchemesPage from './pages/AllSchemesPage.jsx';
import AskAiPage from './pages/AskAiPage.jsx';
import AssistancePage from './pages/AssistancePage.jsx';
import BeneficiaryAiPage from './pages/beneficiary/BeneficiaryAiPage.jsx';
import BeneficiaryOverviewPage from './pages/beneficiary/BeneficiaryOverviewPage.jsx';
import BeneficiaryProfilePage from './pages/beneficiary/BeneficiaryProfilePage.jsx';
import EligibilityCheckerPage from './pages/beneficiary/EligibilityCheckerPage.jsx';
import FindSchemesPage from './pages/beneficiary/FindSchemesPage.jsx';
import PartnersPage from './pages/beneficiary/PartnersPage.jsx';
import RecommendedSchemesPage from './pages/beneficiary/RecommendedSchemesPage.jsx';
import RepaymentCalculatorPage from './pages/beneficiary/RepaymentCalculatorPage.jsx';
import EmiCalculatorPage from './pages/EmiCalculatorPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import PartnerLocatorPage from './pages/PartnerLocatorPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AppPreferencesProvider>
        <AuthProvider>
          <ScrollManager />
          <a className="skip-link" href="#main-content">
            Skip to main content
          </a>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/schemes" element={<AllSchemesPage />} />
              <Route path="/emi-calculator" element={<EmiCalculatorPage />} />
              <Route path="/partners" element={<PartnerLocatorPage />} />
              <Route path="/assistance" element={<AssistancePage />} />
              <Route path="/ask-ai" element={<AskAiPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route
              path="/beneficiary"
              element={
                <RequireAuth>
                  <BeneficiaryLayout />
                </RequireAuth>
              }
            >
              <Route index element={<BeneficiaryOverviewPage />} />
              <Route path="profile" element={<BeneficiaryProfilePage />} />
              <Route path="recommended" element={<RecommendedSchemesPage />} />
              <Route path="schemes" element={<FindSchemesPage />} />
              <Route path="eligibility" element={<EligibilityCheckerPage />} />
              <Route
                path="assistance"
                element={<AssistancePage variant="beneficiary" />}
              />
              <Route path="repayment" element={<RepaymentCalculatorPage />} />
              <Route path="partners" element={<PartnersPage />} />
              <Route path="ai-assistant" element={<BeneficiaryAiPage />} />
            </Route>

            <Route
              path="/admin/documents"
              element={
                <RequireAdmin>
                  <AdminDocumentsLayout />
                </RequireAdmin>
              }
            >
              <Route index element={<AdminDocumentsPage />} />
            </Route>

            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="schemes" element={<ManageSchemesPage />} />
              <Route
                path="eligibility-rules"
                element={<ManageEligibilityRulesPage />}
              />
              <Route path="partners" element={<ManagePartnersPage />} />
              <Route path="applications" element={<AdminApplicationsPage />} />
              <Route
                path="applications/:applicationId"
                element={<AdminApplicationDetailPage />}
              />
              <Route path="sources" element={<VerifiedSourcesPage />} />
            </Route>
          </Routes>
        </AuthProvider>
      </AppPreferencesProvider>
    </BrowserRouter>
  );
}
