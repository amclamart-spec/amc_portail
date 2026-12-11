import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import { getHomeForRole, RESPONSABLE_POLE_ROLES } from './utils/roles';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyEmail from './pages/auth/VerifyEmail';
import GoogleCallback from './pages/auth/GoogleCallback';
import FamilyRegistrationWizard from './pages/auth/FamilyRegistrationWizard';
import ReglementInterieur from './pages/reglement/ReglementInterieur';
import SuperAdminDashboard from './pages/superAdmin/Dashboard';

import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/Users';
import AdminEnrollments from './pages/admin/Enrollments';
import AdminSettings from './pages/admin/Settings';
import AdminRooms from './pages/admin/Rooms';
import AdminTimeslots from './pages/admin/Timeslots';
import AdminLevels from './pages/admin/Levels';
import AdminGradingScales from './pages/admin/GradingScales';
import AdminClasses from './pages/admin/Classes';
import AdminSuiviPedagogique from './pages/admin/SuiviPedagogique';
import AdminClassDetails from './pages/admin/ClassDetails';
import AdminTeachers from './pages/admin/Teachers';
import AdminExports from './pages/admin/Exports';
import AdminMailing from './pages/admin/Mailing';
import AdminProfile from './pages/admin/Profile';
import AdminPlanning from './pages/admin/Planning';
import AdminChat from './pages/admin/Chat';
import AdminPayments from './pages/admin/Payments';
import AdminRefunds from './pages/admin/Refunds';
import AdminJustificatifs from './pages/admin/Justificatifs';
import EnrollmentDashboard from './pages/EnrollmentDashboard';

import TresorierDashboard from './pages/tresorier/Dashboard';
import TresorierPayments from './pages/tresorier/Payments';
import TresorierRefunds from './pages/tresorier/Refunds';

import SocialDashboard    from './pages/social/Dashboard';
import SocialBeneficiaries from './pages/social/Beneficiaries';
import SocialBeneficiaryDetail from './pages/social/BeneficiaryDetail';
import SocialCases         from './pages/social/Cases';
import SocialStock         from './pages/social/Stock';
import SocialDistributions from './pages/social/Distributions';
import SocialCollections   from './pages/social/Collections';
import SocialPurchases     from './pages/social/Purchases';
import SocialBudget        from './pages/social/Budget';
import SocialEligibility   from './pages/social/Eligibility';
import SocialOperators     from './pages/social/Operators';

import VolunteersDashboard from './pages/volunteers/Dashboard';
import VolunteersManage    from './pages/volunteers/Manage';
import VolunteerGroups     from './pages/volunteers/Groups';
import VolunteerEvents     from './pages/volunteers/Events';
import VolunteerProfile    from './pages/volunteers/Profile';
import VolunteerCard       from './pages/volunteers/Card';

import HrDashboard   from './pages/hr/Dashboard';
import HrEmployees   from './pages/hr/Employees';
import HrPayslips    from './pages/hr/Payslips';
import HrProfile     from './pages/hr/Profile';
import HrMyLeaves    from './pages/hr/MyLeaves';
import HrLeaveRequests from './pages/hr/LeaveRequests';
import MyRoles from './pages/MyRoles';

import ProfesseurDashboard from './pages/professeur/Dashboard';
import SuiviPedagogique from './pages/professeur/SuiviPedagogique';
import ResponsablePoleSuiviPedagogique from './pages/responsable/SuiviPedagogique';
import ProfesseurProfile from './pages/professeur/Profile';

import FamilyDashboard from './pages/family/Dashboard';
import FamilyChildren from './pages/family/Children';
import FamilyEnrollment from './pages/family/Enrollment';
import FamilyProfile from './pages/family/Profile';
import FamilyPayments from './pages/family/Payments';
import FamilyPedagogy from './pages/family/SuiviPedagogique';
import FamilyChat from './pages/family/Chat';
import FamilyEvents from './pages/family/Events';

// Rôles ayant accès à l'espace admin
const ADMIN_ROLES = ['ADMIN', 'RESPONSABLE_POLE_CORAN', 'RESPONSABLE_POLE_ARABE', 'RESPONSABLE_POLE_SOUTIEN_SCO', 'RESPONSABLE_POLE_SCIENCE_IS'];
const ADMIN_ONLY  = ['ADMIN'];
// Pôle Social
const SOCIAL_ROLES        = ['RESPONSABLE_POLE_SOCIAL', 'OPERATEUR_SOCIAL', 'SUPER_ADMIN'];
const SOCIAL_MANAGE_ROLES = ['RESPONSABLE_POLE_SOCIAL', 'SUPER_ADMIN'];
// Pôle Bénévoles
const VOLUNTEERS_ROLES        = ['RESPONSABLE_POLE_BENEVOLES', 'BENEVOLE', 'SUPER_ADMIN'];
const VOLUNTEERS_MANAGE_ROLES = ['RESPONSABLE_POLE_BENEVOLES', 'SUPER_ADMIN'];
const VOLUNTEERS_SELF_ROLES   = ['BENEVOLE', 'SUPER_ADMIN'];
// Ressources Humaines
const HR_MANAGE_ROLES = ['RESPONSABLE_RH', 'SUPER_ADMIN'];
const HR_SELF_ROLES   = ['SALARIE', 'SUPER_ADMIN'];

function App() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to={getHomeForRole(user?.role)} />} />
      <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to={getHomeForRole(user?.role)} />} />
      <Route path="/forgot-password" element={!isAuthenticated ? <ForgotPassword /> : <Navigate to={getHomeForRole(user?.role)} />} />
      <Route path="/reset-password" element={!isAuthenticated ? <ResetPassword /> : <Navigate to={getHomeForRole(user?.role)} />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      <Route path="/register/famille-wizard" element={<FamilyRegistrationWizard />} />
      <Route path="/reglement-interieur" element={<ReglementInterieur />} />
      <Route path="/auth/google/callback" element={<GoogleCallback />} />
      <Route path="/super-admin" element={<PrivateRoute roles={['SUPER_ADMIN']}><Layout><SuperAdminDashboard /></Layout></PrivateRoute>} />
      <Route path="/mes-roles" element={<PrivateRoute><Layout><MyRoles /></Layout></PrivateRoute>} />

      <Route path="/admin" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><EnrollmentDashboard /></Layout></PrivateRoute>} />
      <Route path="/admin/users" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminUsers /></Layout></PrivateRoute>} />
      <Route path="/admin/enrollments" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminEnrollments /></Layout></PrivateRoute>} />
      <Route path="/admin/settings" element={<PrivateRoute roles={ADMIN_ONLY}><Layout><AdminSettings /></Layout></PrivateRoute>} />
      <Route path="/admin/payments" element={<PrivateRoute roles={ADMIN_ONLY}><Layout><AdminPayments /></Layout></PrivateRoute>} />
      <Route path="/admin/remboursements" element={<PrivateRoute roles={ADMIN_ONLY}><Layout><AdminRefunds /></Layout></PrivateRoute>} />
      <Route path="/admin/justificatifs" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminJustificatifs /></Layout></PrivateRoute>} />

      <Route path="/admin/salles" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminRooms /></Layout></PrivateRoute>} />
      <Route path="/admin/creneaux" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminTimeslots /></Layout></PrivateRoute>} />
      <Route path="/admin/niveaux" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminLevels /></Layout></PrivateRoute>} />
      <Route path="/admin/parametrage-notes" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminGradingScales /></Layout></PrivateRoute>} />
      <Route path="/admin/classes" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminClasses /></Layout></PrivateRoute>} />
      <Route path="/admin/classes/:id" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminClassDetails /></Layout></PrivateRoute>} />
      <Route path="/admin/suivi-pedagogique" element={<PrivateRoute roles={['ADMIN']}><Layout><AdminSuiviPedagogique /></Layout></PrivateRoute>} />
      <Route path="/admin/professeurs" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminTeachers /></Layout></PrivateRoute>} />
      <Route path="/admin/exports" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminExports /></Layout></PrivateRoute>} />
      <Route path="/admin/planning" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminPlanning /></Layout></PrivateRoute>} />
      <Route path="/admin/chat" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminChat /></Layout></PrivateRoute>} />
      <Route path="/admin/mailing" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminMailing /></Layout></PrivateRoute>} />
      <Route path="/admin/profile" element={<PrivateRoute roles={ADMIN_ROLES}><Layout><AdminProfile /></Layout></PrivateRoute>} />
      <Route path="/admin/tableau-inscriptions" element={<Navigate to="/admin" replace />} />

      {/* Alias historiques */}
      <Route path="/admin/rooms" element={<Navigate to="/admin/salles" replace />} />
      <Route path="/admin/timeslots" element={<Navigate to="/admin/creneaux" replace />} />
      <Route path="/admin/teachers" element={<Navigate to="/admin/professeurs" replace />} />

      <Route path="/tresorier" element={<PrivateRoute roles={['TRESORIER', 'SUPER_ADMIN']}><Layout><TresorierDashboard /></Layout></PrivateRoute>} />
      <Route path="/tresorier/payments" element={<PrivateRoute roles={['TRESORIER', 'SUPER_ADMIN']}><Layout><TresorierPayments scope="all" /></Layout></PrivateRoute>} />
      <Route path="/tresorier/echeanciers" element={<PrivateRoute roles={['TRESORIER', 'SUPER_ADMIN']}><Layout><TresorierPayments scope="plans" /></Layout></PrivateRoute>} />
      <Route path="/tresorier/prelevements" element={<PrivateRoute roles={['TRESORIER', 'SUPER_ADMIN']}><Layout><TresorierPayments scope="debits" /></Layout></PrivateRoute>} />
      <Route path="/tresorier/remboursements" element={<PrivateRoute roles={['TRESORIER', 'SUPER_ADMIN']}><Layout><TresorierRefunds /></Layout></PrivateRoute>} />

      {/* ── Pôle Social ── */}
      <Route path="/social"               element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialDashboard /></Layout></PrivateRoute>} />
      <Route path="/social/beneficiaries" element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialBeneficiaries /></Layout></PrivateRoute>} />
      <Route path="/social/beneficiaries/:id" element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialBeneficiaryDetail /></Layout></PrivateRoute>} />
      <Route path="/social/cases"         element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialCases /></Layout></PrivateRoute>} />
      <Route path="/social/stock"         element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialStock /></Layout></PrivateRoute>} />
      <Route path="/social/distributions" element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialDistributions /></Layout></PrivateRoute>} />
      <Route path="/social/collections"   element={<PrivateRoute roles={SOCIAL_ROLES}><Layout><SocialCollections /></Layout></PrivateRoute>} />
      <Route path="/social/eligibility"   element={<PrivateRoute roles={SOCIAL_MANAGE_ROLES}><Layout><SocialEligibility /></Layout></PrivateRoute>} />
      <Route path="/social/purchases"     element={<PrivateRoute roles={SOCIAL_MANAGE_ROLES}><Layout><SocialPurchases /></Layout></PrivateRoute>} />
      <Route path="/social/budget"        element={<PrivateRoute roles={SOCIAL_MANAGE_ROLES}><Layout><SocialBudget /></Layout></PrivateRoute>} />
      <Route path="/social/operators"     element={<PrivateRoute roles={SOCIAL_MANAGE_ROLES}><Layout><SocialOperators /></Layout></PrivateRoute>} />

      {/* ── Pôle Bénévoles ── */}
      <Route path="/volunteers"         element={<PrivateRoute roles={VOLUNTEERS_MANAGE_ROLES}><Layout><VolunteersDashboard /></Layout></PrivateRoute>} />
      <Route path="/volunteers/manage"  element={<PrivateRoute roles={VOLUNTEERS_MANAGE_ROLES}><Layout><VolunteersManage /></Layout></PrivateRoute>} />
      <Route path="/volunteers/groups"  element={<PrivateRoute roles={VOLUNTEERS_MANAGE_ROLES}><Layout><VolunteerGroups /></Layout></PrivateRoute>} />
      <Route path="/volunteers/events"  element={<PrivateRoute roles={VOLUNTEERS_ROLES}><Layout><VolunteerEvents /></Layout></PrivateRoute>} />
      <Route path="/volunteers/profile" element={<PrivateRoute roles={VOLUNTEERS_SELF_ROLES}><Layout><VolunteerProfile /></Layout></PrivateRoute>} />
      <Route path="/volunteers/card"    element={<PrivateRoute roles={VOLUNTEERS_SELF_ROLES}><Layout><VolunteerCard /></Layout></PrivateRoute>} />

      {/* ── Ressources Humaines ── */}
      <Route path="/hr"           element={<PrivateRoute roles={HR_MANAGE_ROLES}><Layout><HrDashboard /></Layout></PrivateRoute>} />
      <Route path="/hr/employees" element={<PrivateRoute roles={HR_MANAGE_ROLES}><Layout><HrEmployees /></Layout></PrivateRoute>} />
      <Route path="/hr/payslips"  element={<PrivateRoute roles={HR_SELF_ROLES}><Layout><HrPayslips /></Layout></PrivateRoute>} />
      <Route path="/hr/profile"   element={<PrivateRoute roles={HR_SELF_ROLES}><Layout><HrProfile /></Layout></PrivateRoute>} />
      <Route path="/hr/leaves"    element={<PrivateRoute roles={HR_SELF_ROLES}><Layout><HrMyLeaves /></Layout></PrivateRoute>} />
      <Route path="/hr/leave-requests" element={<PrivateRoute roles={HR_MANAGE_ROLES}><Layout><HrLeaveRequests /></Layout></PrivateRoute>} />

      <Route path="/professeur" element={<PrivateRoute roles={['PROFESSEUR']}><Layout><ProfesseurDashboard /></Layout></PrivateRoute>} />
      <Route path="/suivi-pedagogique" element={<PrivateRoute roles={['PROFESSEUR']}><Layout><SuiviPedagogique /></Layout></PrivateRoute>} />
      <Route path="/responsable/suivi-pedagogique" element={<PrivateRoute roles={RESPONSABLE_POLE_ROLES}><Layout><ResponsablePoleSuiviPedagogique /></Layout></PrivateRoute>} />
      <Route path="/professeur/profil" element={<PrivateRoute roles={['PROFESSEUR']}><Layout><ProfesseurProfile /></Layout></PrivateRoute>} />

      <Route path="/famille" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyDashboard /></Layout></PrivateRoute>} />
      <Route path="/famille/chat" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyChat /></Layout></PrivateRoute>} />
      <Route path="/famille/enfants" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyChildren /></Layout></PrivateRoute>} />
      <Route path="/famille/inscription" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyEnrollment /></Layout></PrivateRoute>} />
      <Route path="/famille/inscription/nouveau" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyRegistrationWizard existingFamily /></Layout></PrivateRoute>} />
      <Route path="/famille/paiements" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyPayments /></Layout></PrivateRoute>} />
      <Route path="/famille/profil" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyProfile /></Layout></PrivateRoute>} />
      <Route path="/famille/suivi-pedagogique" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyPedagogy /></Layout></PrivateRoute>} />
      <Route path="/famille/evenements" element={<PrivateRoute roles={['FAMILLE']}><Layout><FamilyEvents /></Layout></PrivateRoute>} />

      <Route path="/" element={<Navigate to={isAuthenticated ? getHomeForRole(user?.role) : '/login'} />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

export default App;