import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Heart,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Package,
  Search,
  ShoppingBag,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import ChatWidget from './ChatWidget';

export default function StoreLayout({
  children,
  showAnnouncement = true,
  showSubnav = false,
  activeCategory = 'all',
  onSelectCategory,
  showFooter = true,
  showCartCount = false,
}) {
  const { categories, totalCartCount, favorites, setChatOpen } = useStore();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const visibleCategories = categories.filter((cat) => cat.trangthai !== 'AN');
  const accountRef = useRef(null);
  const headerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMegaMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setAccountOpen(false);
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const handleCategoryClick = (catId) => {
    setMegaMenuOpen(false);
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

      <header className="store-header" ref={headerRef}>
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
            <Link to="/" className="brand-logo zoom-press">
              HACT.
            </Link>
          </div>

          <div className="header-actions">
            <button
              type="button"
              aria-expanded={megaMenuOpen}
              aria-controls="store-category-menu"
              className={`header-link-btn header-desktop-only ${megaMenuOpen ? 'active' : ''}`}
              onClick={() => {
                setMegaMenuOpen((prev) => !prev);
                setAccountOpen(false);
              }}
            >
              Sản phẩm
            </button>
            <Link to="/danh-muc?timKiem=1" className="header-link-btn header-desktop-only">
              <Search size={18} />
              <span>Tìm kiếm</span>
            </Link>
            <Link
              to="/yeu-thich"
              className="header-icon-btn header-desktop-only"
              aria-label="Sản phẩm yêu thích"
              title="Sản phẩm yêu thích"
            >
              <Heart size={20} />
              {favorites.length > 0 && <span>{favorites.length}</span>}
            </Link>

            <div className="account-menu-wrap" ref={accountRef}>
              <button
                type="button"
                className="header-icon-btn"
                aria-label="Tài khoản của tôi"
                onClick={() => {
                  setAccountOpen((prev) => !prev);
                  setMegaMenuOpen(false);
                }}
              >
                <User size={20} />
              </button>
              {accountOpen && (
                <div className="account-dropdown zoom-pop">
                  <div className="account-dropdown-label">
                    {isAuthenticated ? user?.hoten : 'Tài khoản'}
                  </div>
                  {isAuthenticated ? (
                    <>
                      <Link to="/ho-so" className="account-dropdown-item">
                        <User size={16} />
                        <span>Hồ sơ cá nhân</span>
                      </Link>
                      {(user?.vaitro === 'QUAN_TRI' || user?.vaitro === 'NHAN_VIEN') && (
                        <Link
                          to={user.vaitro === 'QUAN_TRI' ? '/quan-tri' : '/quan-tri/don-hang'}
                          className="account-dropdown-item"
                        >
                          <Package size={16} />
                          <span>Vào trang quản trị</span>
                        </Link>
                      )}
                      <div className="account-dropdown-divider" />
                      <Link to="/don-mua" className="account-dropdown-item">
                        <Package size={16} />
                        <span>Đơn mua của tôi</span>
                      </Link>
                      <Link to="/gio-hang" className="account-dropdown-item">
                        <ShoppingBag size={16} />
                        <span>Giỏ hàng ({totalCartCount})</span>
                      </Link>
                      <Link to="/yeu-thich" className="account-dropdown-item">
                        <Heart size={16} />
                        <span>Sản phẩm yêu thích ({favorites.length})</span>
                      </Link>
                      <div className="account-dropdown-divider" />
                      <button
                        type="button"
                        className="account-dropdown-item"
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-primary)',
                        }}
                        onClick={async () => {
                          setAccountOpen(false);
                          await logout();
                          navigate('/');
                        }}
                      >
                        <LogOut size={16} />
                        <span>Đăng xuất</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <Link to="/dang-nhap" className="account-dropdown-item">
                        <LogIn size={16} />
                        <span>Đăng nhập</span>
                      </Link>
                      <Link to="/dang-ky" className="account-dropdown-item">
                        <UserPlus size={16} />
                        <span>Đăng ký</span>
                      </Link>
                      <div className="account-dropdown-divider" />
                      <Link to="/gio-hang" className="account-dropdown-item">
                        <ShoppingBag size={16} />
                        <span>Giỏ hàng ({totalCartCount})</span>
                      </Link>
                    </>
                  )}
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

        {megaMenuOpen && (
          <nav className="mega-menu" aria-label="Danh mục cửa hàng" id="store-category-menu">
            <div className="container mega-menu-top-inner">
              <div className="filter-chips">
                {visibleCategories.map((cat) => (
                  <button key={cat.id} type="button" className={`chip-btn ${activeCategory === cat.id ? 'active' : ''}`}
                    onClick={() => handleCategoryClick(cat.id)}>{cat.navName}</button>
                ))}
              </div>
              <button type="button" className="header-icon-btn" aria-label="Đóng menu" onClick={() => setMegaMenuOpen(false)}><X size={18} /></button>
            </div>
          </nav>
        )}

        {showSubnav && !megaMenuOpen && (
          <nav className="subnav-bar" aria-label="Danh mục sản phẩm">
            <div className="container subnav-inner">
              <div className="subnav-links">
                {visibleCategories.map((cat) => (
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
              </div>

            </div>
          </nav>
        )}
      </header>

      <main className="page-zoom-enter" style={{ flex: 1 }}>
        {children}
      </main>

      {showFooter && (
        <footer className="store-footer">
          <div className="container store-footer-inner">
            <Link to="/" className="footer-brand zoom-press">
              HACT.
            </Link>
            <div className="footer-links">
              <Link
                to="/quan-tri/dang-nhap"
                style={{ textDecoration: 'underline', fontWeight: 600 }}
              >
                Vận hành cửa hàng
              </Link>
            </div>
            <button
              type="button"
              className="footer-contact-btn"
              onClick={() => setChatOpen(true)}
            >
              <MessageCircle size={18} />
              <span>Liên hệ HACT</span>
            </button>
          </div>
        </footer>
      )}

      <ChatWidget />

      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="mobile-drawer zoom-pop" onClick={(e) => e.stopPropagation()}>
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
              {categories.filter((c) => c.id !== 'all').map((cat) => (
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
              {isAuthenticated ? (
                <>
                  <Link to="/ho-so" className="mobile-drawer-link">
                    Hồ sơ cá nhân ({user?.hoten})
                  </Link>
                  <Link to="/don-mua" className="mobile-drawer-link">
                    Đơn mua của tôi
                  </Link>
                  {(user?.vaitro === 'QUAN_TRI' || user?.vaitro === 'NHAN_VIEN') && (
                    <Link
                      to={user.vaitro === 'QUAN_TRI' ? '/quan-tri' : '/quan-tri/don-hang'}
                      className="mobile-drawer-link"
                    >
                      Vào trang quản trị
                    </Link>
                  )}
                  <div className="account-dropdown-divider" />
                  <button
                    type="button"
                    className="mobile-drawer-link"
                    style={{
                      background: 'none',
                      border: 'none',
                      width: '100%',
                      color: 'var(--color-primary)',
                    }}
                    onClick={async () => {
                      setMobileMenuOpen(false);
                      await logout();
                      navigate('/');
                    }}
                  >
                    <span>Đăng xuất</span>
                    <LogOut size={16} />
                  </button>
                </>
              ) : (
                <>
                  <Link to="/dang-nhap" className="mobile-drawer-link">
                    Đăng nhập
                  </Link>
                  <Link to="/dang-ky" className="mobile-drawer-link">
                    Đăng ký tài khoản
                  </Link>
                  <div className="account-dropdown-divider" />
                  <Link to="/quan-tri/dang-nhap" className="mobile-drawer-link">
                    Cổng vận hành cửa hàng
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
