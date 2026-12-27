import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  ClipboardList,
  FileText,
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
import { useAuth } from '../context/AuthContext';

// HN5-1153: Tạo menu quản trị theo vai trò (chỉ hiện các mục người dùng được phép truy cập)
const ADMIN_MENU_ITEMS = [
  { key: 'dashboard', label: 'Tổng quan', icon: LayoutGrid, to: '/quan-tri', roles: ['QUAN_TRI'] },
  { key: 'orders', label: 'Đơn hàng', icon: ClipboardList, to: '/quan-tri/don-hang', roles: ['QUAN_TRI', 'NHAN_VIEN'] },
  { key: 'products', label: 'Sản phẩm', icon: Shirt, to: '/quan-tri/san-pham', roles: ['QUAN_TRI'] },
  { key: 'categories', label: 'Danh mục', icon: LayoutGrid, to: '/quan-tri/danh-muc', roles: ['QUAN_TRI'] },
  { key: 'inventory', label: 'Tồn kho', icon: Box, to: '/quan-tri/ton-kho', roles: ['QUAN_TRI', 'NHAN_VIEN'] },
  { key: 'promotions', label: 'Khuyến mãi', icon: Tag, to: null, roles: ['QUAN_TRI'] },
  { key: 'customers', label: 'Khách hàng', icon: Users, to: null, roles: ['QUAN_TRI', 'NHAN_VIEN'] },
  { key: 'conversations', label: 'Hội thoại', icon: MessageSquare, to: '/quan-tri/hoi-thoai', roles: ['QUAN_TRI', 'NHAN_VIEN'] },
  { key: 'accounts', label: 'Tài khoản', icon: User, to: '/quan-tri/tai-khoan', roles: ['QUAN_TRI'] },
  { key: 'chatbot', label: 'Cấu hình chatbot', icon: SlidersHorizontal, to: '/quan-tri/cau-hinh-chatbot', roles: ['QUAN_TRI'] },
  { key: 'apidocs', label: 'Tài liệu API', icon: FileText, to: '/quan-tri/tai-lieu-api', roles: ['QUAN_TRI', 'NHAN_VIEN'] },
  { key: 'logout', label: 'Đăng xuất', icon: LogOut, to: '/quan-tri/dang-xuat', roles: ['QUAN_TRI', 'NHAN_VIEN'] },
];

export default function AdminLayout({
  children,
  activeMenu = 'products',
  breadcrumb = 'HACT.  /  Vận hành cửa hàng',
  roleLabel,
  userLabel,
  staffMode = false,
}) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const effectiveRole =
    user?.vaitro === 'NHAN_VIEN'
      ? 'NHAN_VIEN'
      : user?.vaitro === 'QUAN_TRI'
      ? 'QUAN_TRI'
      : staffMode
      ? 'NHAN_VIEN'
      : 'QUAN_TRI';

  const displayRole =
    roleLabel || (effectiveRole === 'NHAN_VIEN' ? 'Nhân viên' : 'Quản trị viên');
  const displayUser =
    userLabel ||
    (user
      ? `${user.hoten} · ${displayRole}`
      : effectiveRole === 'NHAN_VIEN'
      ? 'Linh · Nhân viên'
      : 'Hà · Quản trị viên');

  const items = ADMIN_MENU_ITEMS.filter((i) => i.roles.includes(effectiveRole));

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
          title="Tính năng đang được cập nhật"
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
          <Link to="/" className="brand-logo brand-logo--crimson zoom-press">
            HACT.
          </Link>
          <div className="admin-role-sub">{displayRole}</div>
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

          <div className="admin-user-label">{displayUser}</div>
        </header>

        <main className="admin-content page-zoom-enter" key={location.pathname}>
          {children}
        </main>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer-backdrop" onClick={() => setMobileOpen(false)}>
          <div className="mobile-drawer zoom-pop" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <div>
                <div className="brand-logo brand-logo--crimson">HACT.</div>
                <div className="admin-role-sub">{displayRole}</div>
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
