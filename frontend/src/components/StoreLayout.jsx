import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  Menu,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  Shirt,
  User,
  X,
  ClipboardList,
} from 'lucide-react';
import { CATEGORIES } from '../data/mockData';
import { useStore } from '../context/StoreContext';

export default function StoreLayout({
  children,
  showAnnouncement = true,
  showSubnav = false,
  subnavMode = 'home', // 'home' | 'catalog'
  activeCategory = 'all',
  onSelectCategory,
  showFooter = true,
  showCartCount = false,
}) {
  const { totalCartCount } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [contactNotice, setContactNotice] = useState(false);
  const accountRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleCategoryClick = (catId) => {
    if (onSelectCategory) {
      onSelectCategory(catId);
    } else {
      navigate(catId === 'all' ? '/danh-muc' : `/danh-muc?danhMuc=${catId}`);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {showAnnouncement && (
        <div className="announcement-bar">GIAO HÀNG TOÀN QUỐC</div>
      )}

      <header className="store-header">
        <div className="container store-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="header-icon-btn header-menu-toggle"
              aria-label="Mở menu cửa hàng"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={22} />
            </button>
            <Link to="/" className="brand-logo">
              HACT.
            </Link>
          </div>

          <div className="header-actions">
            <Link to="/danh-muc" className="header-link-btn header-desktop-only">
              Sản phẩm
            </Link>
            <Link to="/danh-muc?timKiem=1" className="header-link-btn header-desktop-only">
              <Search size={18} />
              <span>Tìm kiếm</span>
            </Link>
            <Link
              to="/danh-muc"
              className="header-icon-btn header-desktop-only"
              aria-label="Sản phẩm yêu thích"
              title="Danh mục sản phẩm"
            >
              <Heart size={20} />
            </Link>

            <div className="account-menu-wrap" ref={accountRef}>
              <button
                type="button"
                className="header-icon-btn"
                aria-label="Tài khoản và đơn hàng"
                onClick={() => setAccountOpen((prev) => !prev)}
              >
                <User size={20} />
              </button>
              {accountOpen && (
                <div className="account-dropdown">
                  <div className="account-dropdown-label">Khách hàng</div>
                  <Link to="/don-mua" className="account-dropdown-item">
                    <Package size={16} />
                    <span>Đơn mua của tôi</span>
                  </Link>
                  <Link to="/don-mua/HACT-1024" className="account-dropdown-item">
                    <ClipboardList size={16} />
                    <span>Chi tiết đơn HACT-1024</span>
                  </Link>
                  <div className="account-dropdown-divider" />
                  <div className="account-dropdown-label">Vận hành cửa hàng (Sprint 1)</div>
                  <Link to="/quan-tri/san-pham" className="account-dropdown-item">
                    <Shirt size={16} />
                    <span>Quản lý sản phẩm &amp; biến thể</span>
                  </Link>
                  <Link to="/quan-tri/don-hang" className="account-dropdown-item">
                    <ClipboardList size={16} />
                    <span>Quản lý đơn hàng đa kênh</span>
                  </Link>
                </div>
              )}
            </div>

            <Link to="/gio-hang" className="header-icon-btn" aria-label="Giỏ hàng">
              <ShoppingBag size={20} />
              {(showCartCount || totalCartCount > 0) && (
                <span>{totalCartCount}</span>
              )}
            </Link>
          </div>
        </div>

        {showSubnav && (
          <nav className="subnav-bar" aria-label="Danh mục sản phẩm">
            <div className="container subnav-inner">
              <div className="subnav-links">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    className={`subnav-link ${activeCategory === cat.id ? 'active' : ''}`}
                    style={{ background: 'none', border: 'none', padding: '12px 0' }}
                  >
                    {cat.navName}
                  </button>
                ))}
                {subnavMode === 'home' && (
                  <Link to="/danh-muc" className="subnav-link">
                    Bộ sưu tập mới
                  </Link>
                )}
              </div>

              {subnavMode === 'home' ? (
                <span className="subnav-promo">Ưu đãi mã HACT50 · Giảm 50.000 ₫</span>
              ) : (
                <span className="subnav-note">Miễn phí đổi trả 7 ngày</span>
              )}
            </div>
          </nav>
        )}
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      {showFooter && (
        <footer className="store-footer">
          <div className="container store-footer-inner">
            <Link to="/" className="footer-brand">
              HACT.
            </Link>
            <div className="footer-links">
              Chính sách đổi trả · Giao hàng · Hỗ trợ khách hàng
            </div>
            <button
              type="button"
              className="footer-contact-btn"
              onClick={() => setContactNotice((v) => !v)}
            >
              <MessageCircle size={18} />
              <span>Liên hệ HACT</span>
            </button>
          </div>
          {contactNotice && (
            <div
              className="container"
              style={{
                paddingBottom: '16px',
                fontSize: '13px',
                color: 'rgba(255,255,255,0.8)',
                textAlign: 'right',
              }}
            >
              Hotline HACT: 0989 491 137 · Chatbot AI sẽ được tích hợp ở Sprint 6.
            </div>
          )}
        </footer>
      )}

      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="mobile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <span className="brand-logo brand-logo--crimson">HACT.</span>
              <button
                type="button"
                className="header-icon-btn"
                aria-label="Đóng menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="mobile-drawer-nav">
              <Link to="/" className="mobile-drawer-link">
                Trang chủ
              </Link>
              <Link to="/danh-muc" className="mobile-drawer-link">
                Tất cả sản phẩm
              </Link>
              {CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                <Link
                  key={cat.id}
                  to={`/danh-muc?danhMuc=${cat.id}`}
                  className="mobile-drawer-link"
                >
                  {cat.name}
                </Link>
              ))}
              <div className="account-dropdown-divider" />
              <Link to="/gio-hang" className="mobile-drawer-link">
                Giỏ hàng ({totalCartCount})
              </Link>
              <Link to="/don-mua" className="mobile-drawer-link">
                Đơn mua của tôi
              </Link>
              <div className="account-dropdown-divider" />
              <Link to="/quan-tri/san-pham" className="mobile-drawer-link">
                Quản trị: Sản phẩm &amp; Biến thể
              </Link>
              <Link to="/quan-tri/don-hang" className="mobile-drawer-link">
                Quản trị: Đơn hàng đa kênh
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
