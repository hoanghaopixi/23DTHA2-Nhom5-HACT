import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, LogIn, Mail, User } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';

// HN5-1232: Thiết kế UI Đăng nhập, Đăng ký, Đăng xuất (Figma TK-01 / Đăng nhập 6:5183)
export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Vui lòng nhập đầy đủ địa chỉ email và mật khẩu.');
      return;
    }
    setError('');
    navigate('/don-mua');
  };

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false}>
      <div className="auth-center-wrap">
        <p className="eyebrow-crimson" style={{ textAlign: 'center' }}>
          TÀI KHOẢN
        </p>
        <h1 className="auth-title">Đăng nhập</h1>
        <p className="auth-subtitle">Đăng nhập để lưu mẫu và xem đơn của bạn.</p>

        <form className="white-card auth-card" onSubmit={handleSubmit}>
          {error && <div className="toast-banner">{error}</div>}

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

          <button type="submit" className="btn btn-primary btn-full">
            <LogIn size={18} />
            <span>Đăng nhập và lưu mẫu</span>
          </button>

          <Link to="/danh-muc" className="btn btn-secondary btn-full">
            <ArrowLeft size={18} />
            <span>Quay lại sản phẩm</span>
          </Link>

          <Link to="/dang-ky" className="btn btn-secondary btn-full">
            <User size={18} />
            <span>Tạo tài khoản mới</span>
          </Link>
        </form>
      </div>
    </StoreLayout>
  );
}
