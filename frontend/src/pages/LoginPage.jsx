import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, LogIn, Mail, User } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { useAuth } from '../context/AuthContext';

// HN5-1150: Trang đăng nhập — điều hướng chuẩn theo vai trò và trang trước đó
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const redirectTarget = location.state?.from;

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.vaitro === 'QUAN_TRI') {
        navigate('/quan-tri', { replace: true });
      } else if (user.vaitro === 'NHAN_VIEN') {
        navigate('/quan-tri/don-hang', { replace: true });
      } else {
        navigate(redirectTarget || '/', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate, redirectTarget]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ địa chỉ email và mật khẩu.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      const res = await login(email, password);
      const role = res.nguoiDung?.vaitro;
      if (role === 'QUAN_TRI') {
        navigate('/quan-tri', { replace: true });
      } else if (role === 'NHAN_VIEN') {
        navigate('/quan-tri/don-hang', { replace: true });
      } else {
        // Khách hàng đăng nhập xong quay về trang trước đó (hoặc Trang chủ /)
        navigate(redirectTarget || '/', { replace: true });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false}>
      <div className="auth-center-wrap">
        <p className="eyebrow-crimson" style={{ textAlign: 'center' }}>
          TÀI KHOẢN
        </p>
        <h1 className="auth-title">Đăng nhập</h1>
        <p className="auth-subtitle">Đăng nhập vào tài khoản HACT của bạn.</p>

        <form className="white-card auth-card" onSubmit={handleSubmit}>
          {error && <div className="toast-banner zoom-pop">{error}</div>}

          <div className="input-icon-wrap">
            <Mail size={18} className="input-left-icon" />
            <input
              type="email"
              className="form-input form-input--with-icon"
              placeholder="Địa chỉ email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-icon-wrap">
            <Lock size={18} className="input-left-icon" />
            <input
              type="password"
              className="form-input form-input--with-icon"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            <LogIn size={18} />
            <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
          </button>

          <Link to="/quen-mat-khau" className="btn btn-secondary btn-full">
            <KeyRound size={18} />
            <span>Quên mật khẩu?</span>
          </Link>

          <Link to="/dang-ky" className="btn btn-secondary btn-full">
            <User size={18} />
            <span>Tạo tài khoản mới</span>
          </Link>

          <Link to="/" className="btn btn-secondary btn-full">
            <ArrowLeft size={18} />
            <span>Quay lại cửa hàng</span>
          </Link>
        </form>
      </div>
    </StoreLayout>
  );
}
