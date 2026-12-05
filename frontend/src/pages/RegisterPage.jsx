import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

// HN5-1232: Thiết kế UI Đăng nhập, Đăng ký, Đăng xuất (Figma TK-01 / Đăng ký 56:19516)
export default function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('Mai An');
  const [email, setEmail] = useState('mai.an@example.com');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password) {
      setError('Vui lòng điền đầy đủ thông tin đăng ký.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Mật khẩu xác nhận chưa khớp.');
      return;
    }
    setError('');
    navigate('/dang-nhap');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-surface)' }}>
      <header className="store-header">
        <div className="container store-header-inner">
          <Link to="/" className="brand-logo brand-logo--crimson zoom-press">
            HACT.
          </Link>
        </div>
      </header>

      <main className="auth-center-wrap page-zoom-enter" style={{ flex: 1 }}>
        <p className="eyebrow-crimson" style={{ textAlign: 'center' }}>
          HACT  /  TÀI KHOẢN
        </p>
        <h1 className="auth-title">Đăng ký</h1>

        <form className="white-card auth-card" onSubmit={handleSubmit}>
          {error && <div className="toast-banner">{error}</div>}

          <div className="form-field">
            <label className="form-label" htmlFor="reg-name">
              Họ tên
            </label>
            <input
              id="reg-name"
              type="text"
              className="form-input"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-email">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-pass">
              Mật khẩu
            </label>
            <input
              id="reg-pass"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-confirm">
              Xác nhận mật khẩu
            </label>
            <input
              id="reg-confirm"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full">
            Đăng ký
          </button>

          <Link to="/dang-nhap" className="btn btn-secondary btn-full">
            <ArrowLeft size={18} />
            <span>Về đăng nhập</span>
          </Link>
        </form>
      </main>
    </div>
  );
}
