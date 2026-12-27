import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { ChatbotProvider } from './context/ChatbotContext';
import { RequireAuth } from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductDetailPage from './pages/ProductDetailPage';
import FavoritesPage from './pages/FavoritesPage';
import CartPage from './pages/CartPage';
import OrderConfirmPage from './pages/OrderConfirmPage';
import PaymentResultPage from './pages/PaymentResultPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ProfilePage from './pages/ProfilePage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminLogoutPage from './pages/AdminLogoutPage';
import AdminOverviewPage from './pages/AdminOverviewPage';
import AdminProductsPage from './pages/AdminProductsPage';
import AdminProductEditPage from './pages/AdminProductEditPage';
import AdminCategoriesPage from './pages/AdminCategoriesPage';
import AdminInventoryPage from './pages/AdminInventoryPage';
import AdminAccountsPage from './pages/AdminAccountsPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminOrderDetailPage from './pages/AdminOrderDetailPage';
import AdminPendingWebOrdersPage from './pages/AdminPendingWebOrdersPage';
import AdminManualOrderPage from './pages/AdminManualOrderPage';
import AdminImportOrdersPage from './pages/AdminImportOrdersPage';
import AdminImportOrderResultPage from './pages/AdminImportOrderResultPage';
import AdminConversationsPage from './pages/AdminConversationsPage';
import AdminChatbotConfigPage from './pages/AdminChatbotConfigPage';
import AdminApiDocsPage from './pages/AdminApiDocsPage';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, search]);
  return null;
}

// HN5-1243 & HN5-1244: Đủ route cho toàn bộ trang Sprint 1-4 (giữ cố định top bar, chỉ nội dung <main> zoom)
function AnimatedRoutes() {
  return (
    <Routes>
        {/* Khu vực khách hàng */}
        <Route path="/" element={<HomePage />} />
        <Route path="/danh-muc" element={<CatalogPage />} />
        <Route path="/san-pham/:id" element={<ProductDetailPage />} />
        <Route path="/yeu-thich" element={<FavoritesPage />} />
        <Route path="/gio-hang" element={<CartPage />} />
        <Route path="/xac-nhan-don-hang" element={<OrderConfirmPage />} />
        <Route path="/ket-qua-thanh-toan" element={<PaymentResultPage />} />
        <Route path="/dang-nhap" element={<LoginPage />} />
        <Route path="/dang-ky" element={<RegisterPage />} />
        <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />

        <Route
          path="/ho-so"
          element={
            <RequireAuth loginPath="/dang-nhap">
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/don-mua"
          element={
            <RequireAuth loginPath="/dang-nhap">
              <OrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/lich-su-mua-hang"
          element={
            <RequireAuth loginPath="/dang-nhap">
              <OrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/don-mua/:maDon"
          element={
            <RequireAuth loginPath="/dang-nhap">
              <OrderDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/don-hang/:maDon"
          element={
            <RequireAuth loginPath="/dang-nhap">
              <OrderDetailPage />
            </RequireAuth>
          }
        />

        {/* Cổng vận hành quản trị — phân quyền theo vai trò */}
        <Route path="/quan-tri/dang-nhap" element={<AdminLoginPage />} />
        <Route
          path="/quan-tri"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI']} loginPath="/quan-tri/dang-nhap">
              <AdminOverviewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/don-hang"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/don-hang/cho-xu-ly"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminPendingWebOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/don-hang/nhap-thu-cong"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminManualOrderPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/don-hang/nhap-tep"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminImportOrdersPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/don-hang/ket-qua-nhap"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminImportOrderResultPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/don-hang/:maDon"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminOrderDetailPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/san-pham"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI']} loginPath="/quan-tri/dang-nhap">
              <AdminProductsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/san-pham/:id"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI']} loginPath="/quan-tri/dang-nhap">
              <AdminProductEditPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/danh-muc"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI']} loginPath="/quan-tri/dang-nhap">
              <AdminCategoriesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/ton-kho"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminInventoryPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/tai-khoan"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI']} loginPath="/quan-tri/dang-nhap">
              <AdminAccountsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/hoi-thoai"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminConversationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/cau-hinh-chatbot"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI']} loginPath="/quan-tri/dang-nhap">
              <AdminChatbotConfigPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/tai-lieu-api"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminApiDocsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/quan-tri/dang-xuat"
          element={
            <RequireAuth allowedRoles={['QUAN_TRI', 'NHAN_VIEN']} loginPath="/quan-tri/dang-nhap">
              <AdminLogoutPage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <ChatbotProvider>
          <BrowserRouter>
            <ScrollToTop />
            <AnimatedRoutes />
          </BrowserRouter>
        </ChatbotProvider>
      </StoreProvider>
    </AuthProvider>
  );
}
