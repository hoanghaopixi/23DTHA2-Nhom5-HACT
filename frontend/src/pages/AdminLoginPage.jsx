import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { login, logout, isAuthenticated, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.vaitro === 'QUAN_TRI') {
        navigate('/quan-tri', { replace: true });
      } else if (user.vaitro === 'NHAN_VIEN') {
        navigate('/quan-tri/don-hang', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password.trim()) {
      setError('Vui lòng nhập email và mật khẩu.');
      return;
    }
    try {
      setLoading(true);
      const res = await login(email, password);
      const role = res.nguoiDung?.vaitro;
      if (role === 'KHACH_HANG') {
        await logout();
        setError('Tài khoản này không có quyền truy cập trang quản trị.');
        return;
      }
      navigate(role === 'QUAN_TRI' ? '/quan-tri' : '/quan-tri/don-hang', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-shell page-zoom-enter">
      <section className="admin-login-brand">
        <div className="admin-workspace-logo">HACT.</div>
        <h1 className="admin-workspace-heading">Quản lý cửa hàng</h1>
        <div className="admin-workspace-photo">
          <img src="/images/hero-somi.png" alt="HACT" />
        </div>
      </section>

      <section className="admin-login-panel">
        <form className="white-card admin-login-card" onSubmit={handleSubmit}>
          <p className="eyebrow-crimson">QUẢN TRỊ</p>
          <h2 style={{ margin: 0, fontSize: '28px', fontWeight: 700 }}>Đăng nhập</h2>

          {error && <div className="toast-banner zoom-pop">{error}</div>}

          <div className="form-field">
            <label className="form-label" htmlFor="admin-email">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              className="form-input"
              placeholder="Nhập email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="admin-pass">
              Mật khẩu
            </label>
            <input
              id="admin-pass"
              type="password"
              className="form-input"
              placeholder="Nhập mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="admin-login-actions">
            <Link to="/" className="btn btn-secondary">
              ← Về cửa hàng
            </Link>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
