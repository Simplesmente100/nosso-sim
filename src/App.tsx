import { Suspense, lazy } from "react";
import { BetaFeedbackWidget } from "./components/BetaFeedbackWidget";
import { SkipLink } from "./components/SkipLink";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { DemoBanner } from "./components/DemoBanner";
import { PwaInstallPrompt } from "./components/PwaInstallPrompt";
import { AuthProvider, AuthRedirectHandler } from "./contexts/AuthContext";
import { StorageNotice } from "./components/StorageNotice";
import { BackendStatusNotice } from "./components/BackendStatusNotice";
const ForgotPasswordPage = lazy(() => import("./pages/platform/ForgotPasswordPage").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("./pages/platform/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));
const PrivacyPage = lazy(() => import("./pages/platform/PrivacyPage").then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("./pages/platform/TermsPage").then((m) => ({ default: m.TermsPage })));
const AdminModerationPage = lazy(() => import("./pages/platform/AdminModerationPage").then((m) => ({ default: m.AdminModerationPage })));
const DashboardOnboardingPage = lazy(() => import("./pages/dashboard/DashboardOnboardingPage").then((m) => ({ default: m.DashboardOnboardingPage })));
const DashboardAccountPage = lazy(() => import("./pages/dashboard/DashboardAccountPage").then((m) => ({ default: m.DashboardAccountPage })));
const CoupleAlbumPage = lazy(() => import("./pages/couple/CoupleAlbumPage").then((m) => ({ default: m.CoupleAlbumPage })));
const CoupleEventsPage = lazy(() => import("./pages/couple/CoupleEventsPage").then((m) => ({ default: m.CoupleEventsPage })));
const CoupleGravataPage = lazy(() => import("./pages/couple/CoupleGravataPage").then((m) => ({ default: m.CoupleGravataPage })));
const CoupleLiveWallPage = lazy(() => import("./pages/couple/CoupleLiveWallPage").then((m) => ({ default: m.CoupleLiveWallPage })));
const CoupleExtraPage = lazy(() => import("./pages/couple/CoupleExtraPage").then((m) => ({ default: m.CoupleExtraPage })));
const CoupleGalleryPage = lazy(() => import("./pages/couple/CoupleGalleryPage").then((m) => ({ default: m.CoupleGalleryPage })));
const CoupleGiftsPage = lazy(() => import("./pages/couple/CoupleGiftsPage").then((m) => ({ default: m.CoupleGiftsPage })));
const CoupleHomePage = lazy(() => import("./pages/couple/CoupleHomePage").then((m) => ({ default: m.CoupleHomePage })));
import { CoupleLayout } from "./pages/couple/CoupleLayout";
const CoupleMessagesPage = lazy(() => import("./pages/couple/CoupleMessagesPage").then((m) => ({ default: m.CoupleMessagesPage })));
const CouplePadrinhosPage = lazy(() => import("./pages/couple/CouplePadrinhosPage").then((m) => ({ default: m.CouplePadrinhosPage })));
const CoupleRsvpPage = lazy(() => import("./pages/couple/CoupleRsvpPage").then((m) => ({ default: m.CoupleRsvpPage })));
const CoupleStoryPage = lazy(() => import("./pages/couple/CoupleStoryPage").then((m) => ({ default: m.CoupleStoryPage })));
const DashboardBudgetPage = lazy(() => import("./pages/dashboard/DashboardBudgetPage").then((m) => ({ default: m.DashboardBudgetPage })));
const DashboardCalculatorsPage = lazy(() => import("./pages/dashboard/DashboardCalculatorsPage").then((m) => ({ default: m.DashboardCalculatorsPage })));
const DashboardChecklistPage = lazy(() => import("./pages/dashboard/DashboardChecklistPage").then((m) => ({ default: m.DashboardChecklistPage })));
const DashboardGiftsPage = lazy(() => import("./pages/dashboard/DashboardGiftsPage").then((m) => ({ default: m.DashboardGiftsPage })));
const DashboardInvitesPage = lazy(() => import("./pages/dashboard/DashboardInvitesPage").then((m) => ({ default: m.DashboardInvitesPage })));
import { DashboardLayout } from "./pages/dashboard/DashboardLayout";
const DashboardMessagesPage = lazy(() => import("./pages/dashboard/DashboardMessagesPage").then((m) => ({ default: m.DashboardMessagesPage })));
const DashboardOverviewPage = lazy(() => import("./pages/dashboard/DashboardOverviewPage").then((m) => ({ default: m.DashboardOverviewPage })));
const DashboardPadrinhosPage = lazy(() => import("./pages/dashboard/DashboardPadrinhosPage").then((m) => ({ default: m.DashboardPadrinhosPage })));
const DashboardPhotosPage = lazy(() => import("./pages/dashboard/DashboardPhotosPage").then((m) => ({ default: m.DashboardPhotosPage })));
const DashboardPollsPage = lazy(() => import("./pages/dashboard/DashboardPollsPage").then((m) => ({ default: m.DashboardPollsPage })));
const DashboardRsvpPage = lazy(() => import("./pages/dashboard/DashboardRsvpPage").then((m) => ({ default: m.DashboardRsvpPage })));
const DashboardSitePage = lazy(() => import("./pages/dashboard/DashboardSitePage").then((m) => ({ default: m.DashboardSitePage })));
const DashboardExportPage = lazy(() => import("./pages/dashboard/DashboardExportPage").then((m) => ({ default: m.DashboardExportPage })));
const DashboardPartyPage = lazy(() => import("./pages/dashboard/DashboardPartyPage").then((m) => ({ default: m.DashboardPartyPage })));
const DashboardTeamPage = lazy(() => import("./pages/dashboard/DashboardTeamPage").then((m) => ({ default: m.DashboardTeamPage })));
const BlogPage = lazy(() => import("./pages/platform/BlogPage").then((m) => ({ default: m.BlogPage })));
const HelpPage = lazy(() => import("./pages/platform/HelpPage").then((m) => ({ default: m.HelpPage })));
const VendorsPage = lazy(() => import("./pages/platform/VendorsPage").then((m) => ({ default: m.VendorsPage })));
const LandingPage = lazy(() => import("./pages/platform/LandingPage").then((m) => ({ default: m.LandingPage })));
const LoginPage = lazy(() => import("./pages/platform/LoginPage").then((m) => ({ default: m.LoginPage })));
const SearchPage = lazy(() => import("./pages/platform/SearchPage").then((m) => ({ default: m.SearchPage })));
const SignupPage = lazy(() => import("./pages/platform/SignupPage").then((m) => ({ default: m.SignupPage })));

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <SkipLink />
        <DemoBanner />
        <BackendStatusNotice />
        <AuthRedirectHandler />
        <StorageNotice />
        <PwaInstallPrompt />
        <BetaFeedbackWidget />
        <Suspense
          fallback={
            <div role="status" aria-live="polite" className="min-h-[60vh] flex items-center justify-center text-stone-600 text-sm">
              Carregando...
            </div>
          }
        >
        <Routes>
          {/* Plataforma pública */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/criar" element={<SignupPage />} />
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/buscar" element={<SearchPage />} />
          <Route path="/fornecedores" element={<VendorsPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPage />} />
          <Route path="/ajuda" element={<HelpPage />} />
          <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
          <Route path="/privacidade" element={<PrivacyPage />} />
          <Route path="/termos" element={<TermsPage />} />
          <Route path="/admin" element={<AdminModerationPage />} />

          {/* Site público do casal */}
          <Route path="/casal/:slug" element={<CoupleLayout />}>
            <Route index element={<CoupleHomePage />} />
            <Route path="historia" element={<CoupleStoryPage />} />
            <Route path="evento" element={<CoupleEventsPage />} />
            <Route path="padrinhos" element={<CouplePadrinhosPage />} />
            <Route path="fotos" element={<CoupleGalleryPage />} />
            <Route path="presentes" element={<CoupleGiftsPage />} />
            <Route path="confirmar" element={<CoupleRsvpPage />} />
            <Route path="recados" element={<CoupleMessagesPage />} />
            <Route path="album" element={<CoupleAlbumPage />} />
            <Route path="gravata" element={<CoupleGravataPage />} />
            <Route path="telao" element={<CoupleLiveWallPage />} />
            <Route path="pagina/:pageSlug" element={<CoupleExtraPage />} />
          </Route>

          {/* Painel do casal */}
          <Route path="/painel" element={<DashboardLayout />}>
            <Route index element={<DashboardOverviewPage />} />
            <Route path="site" element={<DashboardSitePage />} />
            <Route path="checklist" element={<DashboardChecklistPage />} />
            <Route path="orcamento" element={<DashboardBudgetPage />} />
            <Route path="calculadoras" element={<DashboardCalculatorsPage />} />
            <Route path="enquetes" element={<DashboardPollsPage />} />
            <Route path="padrinhos" element={<DashboardPadrinhosPage />} />
            <Route path="fotos" element={<DashboardPhotosPage />} />
            <Route path="confirmacoes" element={<DashboardRsvpPage />} />
            <Route path="presentes" element={<DashboardGiftsPage />} />
            <Route path="recados" element={<DashboardMessagesPage />} />
            <Route path="convites" element={<DashboardInvitesPage />} />
            <Route path="festa" element={<DashboardPartyPage />} />
            <Route path="equipe" element={<DashboardTeamPage />} />
            <Route path="exportar" element={<DashboardExportPage />} />
            <Route path="primeiros-passos" element={<DashboardOnboardingPage />} />
            <Route path="conta" element={<DashboardAccountPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </HashRouter>
    </AuthProvider>
  );
}
