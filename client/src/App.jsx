import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Loading from './components/Loading.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';

import Dashboard from './pages/admin/Dashboard.jsx';
import ApartmentList from './pages/admin/ApartmentList.jsx';
import ApartmentForm from './pages/admin/ApartmentForm.jsx';
import ApartmentDetails from './pages/admin/ApartmentDetails.jsx';
import TenantList from './pages/admin/TenantList.jsx';
import TenantForm from './pages/admin/TenantForm.jsx';
import TenantDetails from './pages/admin/TenantDetails.jsx';
import ContractList from './pages/admin/ContractList.jsx';
import ContractForm from './pages/admin/ContractForm.jsx';
import ContractDetails from './pages/admin/ContractDetails.jsx';
import ContractPrint from './pages/admin/ContractPrint.jsx';
import ObligationList from './pages/admin/ObligationList.jsx';
import ObligationDetails from './pages/admin/ObligationDetails.jsx';
import PaymentHistory from './pages/admin/PaymentHistory.jsx';
import MaintenanceList from './pages/admin/MaintenanceList.jsx';
import MaintenanceDetails from './pages/admin/MaintenanceDetails.jsx';
import Reports from './pages/admin/Reports.jsx';
import Settings from './pages/Settings.jsx';

import TenantDashboard from './pages/tenant/TenantDashboard.jsx';
import MyApartment from './pages/tenant/MyApartment.jsx';
import MyContract from './pages/tenant/MyContract.jsx';
import MyPayments from './pages/tenant/MyPayments.jsx';
import MyRequests from './pages/tenant/MyRequests.jsx';
import NewRequest from './pages/tenant/NewRequest.jsx';
import MyRequestDetails from './pages/tenant/MyRequestDetails.jsx';
import Profile from './pages/tenant/Profile.jsx';

// Shows the page only to a logged in user with the right role
function RequireRole({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={user.role === 'ADMIN' ? '/admin' : '/tenant'} replace />;
  return children;
}

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;

  const homePage = !user ? '/login' : user.role === 'ADMIN' ? '/admin' : '/tenant';

  return (
    <Routes>
      <Route path="/" element={<Navigate to={homePage} replace />} />
      <Route path="/login" element={user ? <Navigate to={homePage} replace /> : <Login />} />

      <Route path="/admin/contracts/:id/print" element={<RequireRole role="ADMIN"><ContractPrint /></RequireRole>} />

      <Route path="/admin" element={<RequireRole role="ADMIN"><Layout role="ADMIN" /></RequireRole>}>
        <Route index element={<Dashboard />} />
        <Route path="apartments" element={<ApartmentList />} />
        <Route path="apartments/new" element={<ApartmentForm />} />
        <Route path="apartments/:id" element={<ApartmentDetails />} />
        <Route path="apartments/:id/edit" element={<ApartmentForm />} />
        <Route path="tenants" element={<TenantList />} />
        <Route path="tenants/new" element={<TenantForm />} />
        <Route path="tenants/:id" element={<TenantDetails />} />
        <Route path="tenants/:id/edit" element={<TenantForm />} />
        <Route path="contracts" element={<ContractList />} />
        <Route path="contracts/new" element={<ContractForm />} />
        <Route path="contracts/:id" element={<ContractDetails />} />
        <Route path="contracts/:id/edit" element={<ContractForm />} />
        <Route path="payments" element={<ObligationList />} />
        <Route path="payments/history" element={<PaymentHistory />} />
        <Route path="payments/:id" element={<ObligationDetails />} />
        <Route path="maintenance" element={<MaintenanceList />} />
        <Route path="maintenance/:id" element={<MaintenanceDetails />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="/tenant" element={<RequireRole role="TENANT"><Layout role="TENANT" /></RequireRole>}>
        <Route index element={<TenantDashboard />} />
        <Route path="apartment" element={<MyApartment />} />
        <Route path="contract" element={<MyContract />} />
        <Route path="payments" element={<MyPayments />} />
        <Route path="maintenance" element={<MyRequests />} />
        <Route path="maintenance/new" element={<NewRequest />} />
        <Route path="maintenance/:id" element={<MyRequestDetails />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
