import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { useAuth } from './hooks/useAuth';
import AdminRoute from './components/common/AdminRoute';
import CustomNotification from './components/common/CustomNotification';
import CustomerRoute from './components/common/CustomerRoute';
import LoadingSpinner from './components/common/LoadingSpinner';
import ProtectedRoute from './components/common/ProtectedRoute';

import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import RegistrationStatusPage from './pages/auth/RegistrationStatusPage';

import BeneficiariesPage from './pages/customer/BeneficiariesPage';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import DepositPage from './pages/customer/DepositPage';
import MyAccountsPage from './pages/customer/MyAccountsPage';
import ProfilePage from './pages/customer/ProfilePage';
import TransactionHistoryPage from './pages/customer/TransactionHistoryPage';
import TransferPage from './pages/customer/TransferPage';
import WithdrawPage from './pages/customer/WithdrawPage';

import AccountManagementPage from './pages/admin/AccountManagementPage';
import AdminCustomerDetailsPage from './pages/admin/AdminCustomerDetailsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminDashboard from './pages/admin/AdminDashboard';
import PerformanceTestingPage from './pages/admin/PerformanceTestingPage';
import RegistrationApprovalsPage from './pages/admin/RegistrationApprovalsPage';
import ReportsPage from './pages/admin/ReportsPage';
import TransactionMonitoringPage from './pages/admin/TransactionMonitoringPage';

// Redirects visitors at "/" to login or their role-appropriate dashboard once session restores.
function RootRedirect() {
  const { isAuthenticated, isAdmin, initializing } = useAuth();

  if (initializing) {
    return <LoadingSpinner fullScreen label="Initializing session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={isAdmin ? '/admin/dashboard' : '/dashboard'} replace />;
}

// Root application component configuring providers, notifications, and role-guarded routes.
export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <BrowserRouter>
          <CustomNotification />
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/registration-status" element={<RegistrationStatusPage />} />

            {/* Customer Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <CustomerDashboard />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/accounts"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <MyAccountsPage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/deposit"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <DepositPage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/withdraw"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <WithdrawPage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/transfer"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <TransferPage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/beneficiaries"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <BeneficiariesPage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/transactions"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <TransactionHistoryPage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <CustomerRoute>
                    <ProfilePage />
                  </CustomerRoute>
                </ProtectedRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminDashboard />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/registrations"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <RegistrationApprovalsPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminCustomersPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/customers/:customerId"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AdminCustomerDetailsPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/accounts"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <AccountManagementPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/transactions"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <TransactionMonitoringPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/performance-testing"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <PerformanceTestingPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute>
                  <AdminRoute>
                    <ReportsPage />
                  </AdminRoute>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </NotificationProvider>
  );
}
