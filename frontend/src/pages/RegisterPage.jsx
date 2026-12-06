import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// HN5-1148: Form đăng ký tài khoản — đăng ký xong về Trang chủ /
export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isAuthenticated } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validate = () => {
    const errs = {};
    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    if (!fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên.';
    if (!email.trim() || !emailRegex.test(email.trim())) errs.email = 'Địa chỉ email không hợp lệ.';
    if (password.length < 6) errs.password = 'Mật khẩu phải có ít nhất 6 ký tự.';
    if (password !== confirmPassword) errs.confirmPassword = 'Mật khẩu xác nhận chưa khớp.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    try {
      setLoading(true);
      await register({ hoten: fullName, email, matkhau: password });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setLoading(false);
    }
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

        <form className="white-card auth-card" onSubmit={handleSubmit} noValidate>
          {serverError && <div className="toast-banner zoom-pop">{serverError}</div>}

          <div className="form-field">
            <label className="form-label" htmlFor="reg-name">
              Họ tên
            </label>
            <input
              id="reg-name"
              type="text"
              className="form-input"
              placeholder="Nhập họ và tên"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            {fieldErrors.fullName && (
              <span style={{ color: 'var(--color-primary)', fontSize: '12px', fontWeight: 600 }}>
                {fieldErrors.fullName}
              </span>
            )}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-email">
              Email
            </label>
            <input
              id="reg-email"
              type="email"
              className="form-input"
              placeholder="Nhập địa chỉ email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && (
              <span style={{ color: 'var(--color-primary)', fontSize: '12px', fontWeight: 600 }}>
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-pass">
              Mật khẩu
            </label>
            <input
              id="reg-pass"
              type="password"
              className="form-input"
              placeholder="Tối thiểu 6 ký tự"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && (
              <span style={{ color: 'var(--color-primary)', fontSize: '12px', fontWeight: 600 }}>
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="reg-confirm">
              Xác nhận mật khẩu
            </label>
            <input
              id="reg-confirm"
              type="password"
              className="form-input"
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            {fieldErrors.confirmPassword && (
              <span style={{ color: 'var(--color-primary)', fontSize: '12px', fontWeight: 600 }}>
                {fieldErrors.confirmPassword}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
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
