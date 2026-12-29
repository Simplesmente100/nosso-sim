import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { DemoBanner } from "./components/DemoBanner";
import { PwaInstallPrompt } from "./components/PwaInstallPrompt";
import { AuthProvider, AuthRedirectHandler } from "./contexts/AuthContext";
import { StorageNotice } from "./components/StorageNotice";
import { BackendStatusNotice } from "./components/BackendStatusNotice";
import { ForgotPasswordPage } from "./pages/platform/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/platform/ResetPasswordPage";
import { PrivacyPage } from "./pages/platform/PrivacyPage";
import { TermsPage } from "./pages/platform/TermsPage";
import { AdminModerationPage } from "./pages/platform/AdminModerationPage";
import { DashboardAccountPage } from "./pages/dashboard/DashboardAccountPage";
import { CoupleAlbumPage } from "./pages/couple/CoupleAlbumPage";
import { CoupleEventsPage } from "./pages/couple/CoupleEventsPage";
import { CoupleGravataPage } from "./pages/couple/CoupleGravataPage";
import { CoupleLiveWallPage } from "./pages/couple/CoupleLiveWallPage";
import { CoupleExtraPage } from "./pages/couple/CoupleExtraPage";
import { CoupleGalleryPage } from "./pages/couple/CoupleGalleryPage";
import { CoupleGiftsPage } from "./pages/couple/CoupleGiftsPage";
import { CoupleHomePage } from "./pages/couple/CoupleHomePage";
import { CoupleLayout } from "./pages/couple/CoupleLayout";
import { CoupleMessagesPage } from "./pages/couple/CoupleMessagesPage";
import { CouplePadrinhosPage } from "./pages/couple/CouplePadrinhosPage";
import { CoupleRsvpPage } from "./pages/couple/CoupleRsvpPage";
import { CoupleStoryPage } from "./pages/couple/CoupleStoryPage";
import { DashboardBudgetPage } from "./pages/dashboard/DashboardBudgetPage";
import { DashboardCalculatorsPage } from "./pages/dashboard/DashboardCalculatorsPage";
import { DashboardChecklistPage } from "./pages/dashboard/DashboardChecklistPage";
import { DashboardGiftsPage } from "./pages/dashboard/DashboardGiftsPage";
import { DashboardInvitesPage } from "./pages/dashboard/DashboardInvitesPage";
import { DashboardLayout } from "./pages/dashboard/DashboardLayout";
import { DashboardMessagesPage } from "./pages/dashboard/DashboardMessagesPage";
import { DashboardOverviewPage } from "./pages/dashboard/DashboardOverviewPage";
import { DashboardPadrinhosPage } from "./pages/dashboard/DashboardPadrinhosPage";
import { DashboardPhotosPage } from "./pages/dashboard/DashboardPhotosPage";
import { DashboardPollsPage } from "./pages/dashboard/DashboardPollsPage";
import { DashboardRsvpPage } from "./pages/dashboard/DashboardRsvpPage";
import { DashboardSitePage } from "./pages/dashboard/DashboardSitePage";
import { DashboardExportPage } from "./pages/dashboard/DashboardExportPage";
import { DashboardPartyPage } from "./pages/dashboard/DashboardPartyPage";
import { DashboardTeamPage } from "./pages/dashboard/DashboardTeamPage";
import { BlogPage } from "./pages/platform/BlogPage";
import { HelpPage } from "./pages/platform/HelpPage";
import { VendorsPage } from "./pages/platform/VendorsPage";
import { LandingPage } from "./pages/platform/LandingPage";
import { LoginPage } from "./pages/platform/LoginPage";
import { SearchPage } from "./pages/platform/SearchPage";
import { SignupPage } from "./pages/platform/SignupPage";

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <DemoBanner />
        <BackendStatusNotice />
        <AuthRedirectHandler />
        <StorageNotice />
        <PwaInstallPrompt />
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
            <Route path="conta" element={<DashboardAccountPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
