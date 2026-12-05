import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  ClipboardList,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Shirt,
  SlidersHorizontal,
  Tag,
  User,
  Users,
  X,
} from 'lucide-react';

const ADMIN_MENU_ITEMS = [
  { key: 'dashboard', label: 'Tổng quan', icon: LayoutGrid, to: '/quan-tri' },
  { key: 'orders', label: 'Đơn hàng', icon: ClipboardList, to: '/quan-tri/don-hang' },
  { key: 'products', label: 'Sản phẩm', icon: Shirt, to: '/quan-tri/san-pham' },
  { key: 'categories', label: 'Danh mục', icon: LayoutGrid, to: null },
  { key: 'inventory', label: 'Tồn kho', icon: Box, to: null },
  { key: 'promotions', label: 'Khuyến mãi', icon: Tag, to: null },
  { key: 'customers', label: 'Khách hàng', icon: Users, to: null },
  { key: 'conversations', label: 'Hội thoại', icon: MessageSquare, to: null },
  { key: 'accounts', label: 'Tài khoản', icon: User, to: null },
  { key: 'chatbot', label: 'Cấu hình chatbot', icon: SlidersHorizontal, to: null },
  { key: 'logout', label: 'Đăng xuất', icon: LogOut, to: '/quan-tri/dang-xuat' },
];

export default function AdminLayout({
  children,
  activeMenu = 'products',
  breadcrumb = 'HACT.  /  Vận hành cửa hàng',
  roleLabel = 'Quản trị viên',
  userLabel = 'Hà · Quản trị viên',
  staffMode = false,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const items = staffMode
    ? ADMIN_MENU_ITEMS.filter((i) =>
        ['orders', 'inventory', 'customers', 'conversations', 'logout'].includes(i.key)
      )
    : ADMIN_MENU_ITEMS;

  const renderNavItems = () =>
    items.map((item) => {
      const Icon = item.icon;
      const isActive = item.key === activeMenu;
      if (item.to) {
        return (
          <Link
            key={item.key}
            to={item.to}
            className={`admin-nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setMobileOpen(false)}
          >
            <Icon size={18} />
            <span>{item.label}</span>
          </Link>
        );
      }
      return (
        <button
          key={item.key}
          type="button"
          className="admin-nav-item disabled"
          title="Chức năng thuộc Sprint sau"
          disabled
        >
          <Icon size={18} />
          <span>{item.label}</span>
        </button>
      );
    });

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-head">
          <Link to="/" className="brand-logo brand-logo--crimson">
            HACT.
          </Link>
          <div className="admin-role-sub">{roleLabel}</div>
        </div>

        <nav className="admin-nav" aria-label="Menu quản trị">
          {renderNavItems()}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
          <Link to="/" className="admin-nav-item">
            <ArrowLeft size={16} />
            <span>Về cửa hàng</span>
          </Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="header-icon-btn header-menu-toggle"
              aria-label="Mở menu quản trị"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="admin-breadcrumb">{breadcrumb}</div>
          </div>

          <div className="admin-user-label">{userLabel}</div>
        </header>

        <main className="admin-content" key={location.pathname}>
          {children}
        </main>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileOpen(false)}>
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <div>
                <div className="brand-logo brand-logo--crimson">HACT.</div>
                <div className="admin-role-sub">{roleLabel}</div>
              </div>
              <button
                type="button"
                className="header-icon-btn"
                onClick={() => setMobileOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <nav className="admin-nav">{renderNavItems()}</nav>
            <Link to="/" className="admin-nav-item" onClick={() => setMobileOpen(false)}>
              <ArrowLeft size={16} />
              <span>Về cửa hàng</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
