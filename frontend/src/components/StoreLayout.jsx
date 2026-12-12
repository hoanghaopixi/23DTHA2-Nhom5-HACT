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
  subnavMode = 'home', // 'home' | 'catalog'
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
  const [contactNotice, setContactNotice] = useState(false);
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

        {/* Mega Menu đồng bộ 100% theo Figma CH-01 / Menu cửa hàng (6:5675) */}
        {megaMenuOpen && (
          <div className="mega-menu zoom-pop">
            <div className="mega-menu-top">
              <div className="container mega-menu-top-inner">
                <div className="filter-chips">
                  <button
                    type="button"
                    className="chip-btn active"
                    onClick={() => handleCategoryClick('ao-so-mi')}
                  >
                    Áo sơ mi
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => handleCategoryClick('ao-thun')}
                  >
                    Áo thun
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => handleCategoryClick('quan-cong-so')}
                  >
                    Quần
                  </button>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => handleCategoryClick('chan-vay')}
                  >
                    Váy
                  </button>
                </div>

                <div className="filter-chips">
                  <Link to="/yeu-thich" className="chip-btn">
                    Yêu thích
                  </Link>
                  <Link to={isAuthenticated ? '/ho-so' : '/dang-nhap'} className="chip-btn">
                    {isAuthenticated ? 'Hồ sơ' : 'Đăng nhập'}
                  </Link>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => setMegaMenuOpen(false)}
                  >
                    Đóng menu
                  </button>
                </div>
              </div>
            </div>

            <div className="container mega-menu-body">
              <div className="mega-col">
                <div className="mega-col-title">ÁO NỮ CÔNG SỞ</div>
                <Link to="/san-pham/SM01" className="mega-col-link">Áo sơ mi poplin</Link>
                <Link to="/san-pham/AT01" className="mega-col-link">Áo thun cotton basic</Link>
                <Link to="/san-pham/SM06" className="mega-col-link">Áo kiểu dáng suông</Link>
                <button
                  type="button"
                  className="mega-col-all"
                  onClick={() => handleCategoryClick('ao-so-mi')}
                >
                  Xem tất cả áo →
                </button>
              </div>

              <div className="mega-col">
                <div className="mega-col-title">QUẦN &amp; CHÂN VÁY</div>
                <Link to="/san-pham/QU01" className="mega-col-link">Quần ly suông ống rộng</Link>
                <Link to="/san-pham/VA01" className="mega-col-link">Váy chữ A midi</Link>
                <Link to="/danh-muc?danhMuc=quan-cong-so" className="mega-col-link">
                  Set đồ đi làm thanh lịch
                </Link>
                <button
                  type="button"
                  className="mega-col-all"
                  onClick={() => handleCategoryClick('quan-cong-so')}
                >
                  Xem tất cả quần &amp; váy →
                </button>
              </div>

              <div className="mega-col">
                <div className="mega-col-title">BỘ SƯU TẬP &amp; ƯU ĐÃI</div>
                <Link to="/danh-muc?danhMuc=ao-so-mi" className="mega-col-link">
                  Sơ mi cho ngày đi làm
                </Link>
                <Link to="/danh-muc" className="mega-col-link">Thiết kế mới tháng 12</Link>
                <Link to="/gio-hang" className="mega-col-link">Ưu đãi mã HACT50 (-50K)</Link>
                <Link to="/san-pham/SM01" className="mega-col-all">
                  Hướng dẫn chọn size
                </Link>
              </div>

              <div className="mega-featured-grid">
                <Link to="/san-pham/SM01" className="mega-featured-card">
                  <div className="mega-featured-img-wrap">
                    <img src="/images/ao-somi-poplin-trang.png" alt="Áo sơ mi poplin" />
                  </div>
                  <strong>Áo sơ mi poplin</strong>
                  <span>399.000 ₫ · Trắng / Hồng</span>
                </Link>
                <Link to="/san-pham/QU01" className="mega-featured-card">
                  <div className="mega-featured-img-wrap">
                    <img src="/images/quan-ly-suong-den.png" alt="Quần ly suông" />
                  </div>
                  <strong>Quần ly suông</strong>
                  <span>549.000 ₫ · Đen công sở</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {showSubnav && !megaMenuOpen && (
          <nav className="subnav-bar" aria-label="Danh mục sản phẩm">
            <div className="container subnav-inner">
              <div className="subnav-links">
                {categories.map((cat) => (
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

              {subnavMode === 'home' ? (
                <span className="subnav-promo">Ưu đãi mã HACT50 · Giảm 50.000 ₫</span>
              ) : (
                <span className="subnav-note">Miễn phí đổi trả 7 ngày</span>
              )}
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
              <span>Chính sách đổi trả · Giao hàng · Hỗ trợ khách hàng · </span>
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
