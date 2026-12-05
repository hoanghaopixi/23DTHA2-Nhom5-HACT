import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import OrderDetailPage from './pages/OrderDetailPage';
import AdminProductsPage from './pages/AdminProductsPage';
import AdminProductEditPage from './pages/AdminProductEditPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import AdminOrderDetailPage from './pages/AdminOrderDetailPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminLogoutPage from './pages/AdminLogoutPage';
import AdminOverviewPage from './pages/AdminOverviewPage';

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* Sprint 1 */}
          <Route path="/" element={<HomePage />} />
          <Route path="/danh-muc" element={<CatalogPage />} />
          <Route path="/san-pham/:id" element={<ProductDetailPage />} />
          <Route path="/gio-hang" element={<CartPage />} />
          <Route path="/don-mua" element={<OrdersPage />} />
          <Route path="/don-mua/:maDon" element={<OrderDetailPage />} />
          <Route path="/quan-tri/don-hang" element={<AdminOrdersPage />} />
          <Route path="/quan-tri/don-hang/:maDon" element={<AdminOrderDetailPage />} />
          <Route path="/quan-tri/san-pham" element={<AdminProductsPage />} />
          <Route path="/quan-tri/san-pham/:id" element={<AdminProductEditPage />} />

          {/* Sprint 2: HN5-1232 (Auth UI) & HN5-1154 (Admin Layout) */}
          <Route path="/dang-nhap" element={<LoginPage />} />
          <Route path="/dang-ky" element={<RegisterPage />} />
          <Route path="/quan-tri" element={<AdminOverviewPage />} />
          <Route path="/quan-tri/dang-nhap" element={<AdminLoginPage />} />
          <Route path="/quan-tri/dang-xuat" element={<AdminLogoutPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
