import { Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from '../components/Layout/MainLayout'
import Home from '../pages/Home/Home'
import Login from '../pages/Login/Login'
import StudentAuth from '../pages/StudentAuth/StudentAuth'
import CompanyAuth from '../pages/CompanyAuth/CompanyAuth'
import ForgotPassword from '../pages/ForgotPassword/ForgotPassword'
import AdminLogin from '../pages/Admin/AdminLogin'
import Contact from '../pages/Contact/Contact'
import Approach from '../pages/Approach/Approach'
import CompanyRubric from '../pages/CompanyRubric/CompanyRubric'
import OtpVerification from '../pages/Otp/OtpVerification'
import StudentDashboard from '../pages/StudentDashboard/StudentDashboard'
import CompanyDashboard from '../pages/CompanyDashboard/CompanyDashboard'
import AdminDashboard from '../pages/Admin/AdminDashboard'
import ProtectedRoute from './ProtectedRoute'
import AdminUsers from '../pages/Admin/AdminUsers'
import StudentOffers from '../pages/StudentOffers/StudentOffers'
import OfferDetail from '../pages/StudentOffers/OfferDetail'
import StudentApplications from '../pages/StudentOffers/StudentApplications'
import CompanyOffers from '../pages/CompanyOffers/CompanyOffers'
import OfferForm from '../pages/CompanyOffers/OfferForm'
import CompanyCandidates from '../pages/CompanyOffers/CompanyCandidates'
import CompanyCandidateProfile from '../pages/CompanyOffers/CompanyCandidateProfile'
import WorkspaceSection from '../pages/Shared/WorkspaceSection'
import AdminOffers from '../pages/Admin/AdminOffers'
import CompanyApplications from '../pages/CompanyOffers/CompanyApplications'
import CompanyProfile from '../pages/CompanyProfile/CompanyProfile'
import CompanyLaboratory from '../pages/CompanyLaboratory/CompanyLaboratory'
import StudentProfile from '../pages/StudentProfile/StudentProfile'
import NotificationsPage from '../pages/Notifications/NotificationsPage'
import { PATHS } from './paths'

export default function AppRouter() {
  return (
    <Routes>
      <Route path={PATHS.STUDENT_LOGIN} element={<StudentAuth mode="login" />} />
      <Route path={PATHS.STUDENT_REGISTER} element={<StudentAuth mode="register" />} />
      <Route path={PATHS.COMPANY_LOGIN} element={<CompanyAuth mode="login" />} />
      <Route path={PATHS.COMPANY_REGISTER} element={<CompanyAuth mode="register" />} />
      <Route path={PATHS.STUDENT_FORGOT_PASSWORD} element={<ForgotPassword role="student" />} />
      <Route path={PATHS.COMPANY_FORGOT_PASSWORD} element={<ForgotPassword role="company" />} />
      <Route path={PATHS.ADMIN_FORGOT_PASSWORD} element={<ForgotPassword role="admin" />} />
      <Route path={PATHS.ADMIN_LOGIN} element={<AdminLogin />} />
      <Route path={PATHS.CONTACT} element={<Contact />} />
      <Route path={PATHS.APPROACH} element={<Approach />} />
      <Route path={PATHS.COMPANY_RUBRIC} element={<CompanyRubric />} />
      <Route path={PATHS.OTP} element={<OtpVerification />} />
      <Route path={PATHS.STUDENT_DASHBOARD} element={<StudentDashboard />} />
      <Route path={PATHS.COMPANY_DASHBOARD} element={<CompanyDashboard />} />
      <Route path="/etudiant/offres" element={<StudentOffers />} />
      <Route path="/etudiant/offres/:id" element={<OfferDetail />} />
      <Route path="/etudiant/candidatures" element={<StudentApplications />} />
      <Route path="/entreprise/offres" element={<CompanyOffers />} />
      <Route path="/entreprise/offres/ajouter" element={<OfferForm />} />
      <Route path="/entreprise/offres/:offerId/candidats" element={<CompanyCandidates />} />
      <Route path="/entreprise/candidats/:applicationId" element={<CompanyCandidateProfile />} />
      <Route path="/entreprise/laboratoire" element={<CompanyLaboratory />} />
      <Route path="/entreprise/candidatures" element={<CompanyApplications />} />
      <Route path="/entreprise/classement" element={<WorkspaceSection section="ranking" role="company" />} />
      <Route path="/entreprise/comparaison" element={<WorkspaceSection section="comparison" role="company" />} />
      <Route path="/entreprise/candidats-selectionnes" element={<WorkspaceSection section="selected" role="company" />} />
      <Route path="/entreprise/profil" element={<CompanyProfile />} />
      <Route path="/etudiant/profil" element={<StudentProfile />} />
      <Route path="/etudiant/notifications" element={<NotificationsPage role="student" />} />
      <Route path="/entreprise/notifications" element={<NotificationsPage role="company" />} />
      <Route path="/admin/offres" element={<ProtectedRoute><AdminOffers /></ProtectedRoute>} />
      <Route
        path={PATHS.ADMIN_DASHBOARD}
        element={
          <ProtectedRoute>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/utilisateurs"
        element={<ProtectedRoute><AdminUsers roleFilter="all" /></ProtectedRoute>}
      />
      <Route
        path="/admin/entreprises"
        element={<ProtectedRoute><AdminUsers roleFilter="company" /></ProtectedRoute>}
      />
      <Route element={<MainLayout />}>
        <Route path={PATHS.HOME} element={<Home />} />
        <Route path={PATHS.LOGIN} element={<Login />} />
        <Route path={PATHS.NOT_FOUND} element={<Navigate to={PATHS.HOME} replace />} />
      </Route>
    </Routes>
  )
}
