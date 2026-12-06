import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Box, Heart, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// HN5-1138: Hồ sơ cá nhân — lấy dữ liệu thật từ tài khoản đang đăng nhập
export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, saveProfile, logout } = useAuth();

  const [hoten, setHoten] = useState(user?.hoten || '');
  const [sodienthoai, setSodienthoai] = useState(user?.sodienthoai || '');
  const [diachi, setDiachi] = useState(user?.diachi || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setHoten(user.hoten || '');
      setSodienthoai(user.sodienthoai || '');
      setDiachi(user.diachi || '');
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!hoten.trim()) {
      setError('Họ tên không được để trống.');
      return;
    }
    const cleanPhone = sodienthoai.trim();
    if (cleanPhone && !/^(0|\+84)[0-9]{9,10}$/.test(cleanPhone)) {
      setError('Số điện thoại không hợp lệ (cần 10-11 chữ số, bắt đầu bằng 0 hoặc +84).');
      return;
    }
    try {
      setSaving(true);
      await saveProfile({ hoten: hoten.trim(), sodienthoai: cleanPhone, diachi: diachi.trim() });
      setMessage('Đã lưu thông tin hồ sơ cá nhân thành công.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="store-header">
        <div className="container store-header-inner">
          <Link to="/" className="brand-logo brand-logo--crimson zoom-press">
            HACT.
          </Link>

          <div className="header-actions">
            <Link to="/ho-so" className="btn btn-secondary btn-sm">
              <User size={16} />
              <span>Tài khoản</span>
            </Link>
            <Link to="/don-mua" className="btn btn-secondary btn-sm">
              <Box size={16} />
              <span>Đơn mua</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="orders-page-bg page-zoom-enter" style={{ flex: 1 }}>
        <div className="orders-center-wrap">
          <Link to="/" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Quay lại cửa hàng</span>
          </Link>
          <p className="eyebrow-crimson">HACT  /  TÀI KHOẢN</p>
          <h1 className="page-title-lg" style={{ marginBottom: '4px' }}>
            Tài khoản của tôi
          </h1>

          <form className="white-card" onSubmit={handleSave}>
            <div className="account-tabs">
              <div className="account-tab active">
                <User size={18} />
                <span>Hồ sơ</span>
              </div>
              <Link to="/don-mua" className="account-tab">
                <Box size={18} />
                <span>Đơn mua</span>
              </Link>
              <Link to="/yeu-thich" className="account-tab">
                <Heart size={18} />
                <span>Yêu thích</span>
              </Link>
            </div>

            {message && <div className="notice-success-bar zoom-pop">{message}</div>}
            {error && <div className="toast-banner zoom-pop">{error}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="pf-name">
                Họ tên
              </label>
              <input
                id="pf-name"
                className="form-input"
                value={hoten}
                onChange={(e) => setHoten(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="pf-email">
                Email
              </label>
              <input
                id="pf-email"
                className="form-input"
                value={user?.email || ''}
                disabled
                style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-muted)' }}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="pf-phone">
                Điện thoại
              </label>
              <input
                id="pf-phone"
                className="form-input"
                placeholder="Nhập số điện thoại"
                value={sodienthoai}
                onChange={(e) => setSodienthoai(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="pf-addr">
                Địa chỉ nhận hàng
              </label>
              <input
                id="pf-addr"
                className="form-input"
                placeholder="Nhập địa chỉ nhận hàng"
                value={diachi}
                onChange={(e) => setDiachi(e.target.value)}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
                marginTop: '6px',
              }}
            >
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Chỉnh sửa hồ sơ'}
                </button>
                <Link to="/quen-mat-khau" className="btn btn-secondary">
                  Đổi mật khẩu
                </Link>
              </div>

              <button
                type="button"
                className="btn btn-soft-danger"
                onClick={handleLogout}
              >
                Đăng xuất
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
