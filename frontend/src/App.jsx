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

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          {/* HN5-1098: Thiết kế homepage UI */}
          <Route path="/" element={<HomePage />} />

          {/* HN5-1100: Thiết kế giao diện danh mục */}
          <Route path="/danh-muc" element={<CatalogPage />} />

          {/* HN5-1111: Thiết kế giao diện chi tiết sản phẩm */}
          <Route path="/san-pham/:id" element={<ProductDetailPage />} />

          {/* HN5-1129: Thiết kế giao diện giỏ hàng */}
          <Route path="/gio-hang" element={<CartPage />} />

          {/* HN5-1131: Thiết kế giao diện đơn hàng và chi tiết đơn hàng (Khách hàng & Quản trị) */}
          <Route path="/don-mua" element={<OrdersPage />} />
          <Route path="/don-mua/:maDon" element={<OrderDetailPage />} />
          <Route path="/quan-tri/don-hang" element={<AdminOrdersPage />} />
          <Route path="/quan-tri/don-hang/:maDon" element={<AdminOrderDetailPage />} />

          {/* HN5-1115: Thiết kế giao diện sản phẩm và biến thể */}
          <Route path="/quan-tri/san-pham" element={<AdminProductsPage />} />
          <Route path="/quan-tri/san-pham/:id" element={<AdminProductEditPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
