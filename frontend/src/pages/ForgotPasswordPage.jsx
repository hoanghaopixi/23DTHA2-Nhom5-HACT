import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react';
import { apiForgotPassword, apiResetPassword } from '../services/api';

// HN5-1142: Tạo trang đặt lại mật khẩu (Figma TK-02 / Quên mật khẩu 56:19662)
export default function ForgotPasswordPage() {
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequestToken = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email.trim()) {
      setError('Vui lòng nhập email tài khoản.');
      return;
    }
    try {
      setLoading(true);
      const res = await apiForgotPassword(email);
      setResetToken(res.maXacMinhDemo || '');
      setMessage(
        `${res.message} Mã xác minh: ${res.maXacMinhDemo}`
      );
      setStep('reset');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!resetToken.trim()) {
      setError('Vui lòng nhập mã xác minh đặt lại mật khẩu.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu mới cần tối thiểu 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    try {
      setLoading(true);
      const res = await apiResetPassword(resetToken, newPassword);
      setMessage(res.message);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message);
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
        <h1 className="auth-title">Quên mật khẩu</h1>

        {step === 'request' ? (
          <form className="white-card auth-card" onSubmit={handleRequestToken}>
            <p style={{ margin: 0, fontSize: '15px', color: 'var(--color-text)' }}>
              Điền email để nhận đường dẫn đặt mật khẩu mới.
            </p>

            {error && <div className="toast-banner">{error}</div>}
            {message && <div className="notice-success-bar">{message}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="fp-email">
                Email
              </label>
              <input
                id="fp-email"
                type="email"
                className="form-input"
                placeholder="Nhập địa chỉ email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              <Mail size={18} />
              <span>{loading ? 'Đang tạo liên kết...' : 'Gửi liên kết'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => setStep('reset')}
            >
              Đã có mã xác minh? Đặt mật khẩu mới
            </button>

            <Link to="/dang-nhap" className="btn btn-secondary btn-full">
              <ArrowLeft size={18} />
              <span>Về đăng nhập</span>
            </Link>
          </form>
        ) : (
          <form className="white-card auth-card" onSubmit={handleResetPassword}>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)' }}>
              Nhập mã xác minh vừa nhận và đặt mật khẩu mới (chỉ dùng 1 lần trong 15 phút).
            </p>

            {error && <div className="toast-banner">{error}</div>}
            {message && <div className="notice-success-bar">{message}</div>}

            <div className="form-field">
              <label className="form-label" htmlFor="rp-token">
                Mã xác minh (Token)
              </label>
              <input
                id="rp-token"
                className="form-input"
                placeholder="RST-XXXXXXXX"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="rp-pass">
                Mật khẩu mới
              </label>
              <input
                id="rp-pass"
                type="password"
                className="form-input"
                placeholder="Tối thiểu 6 ký tự"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="rp-confirm">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="rp-confirm"
                type="password"
                className="form-input"
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
              <KeyRound size={18} />
              <span>{loading ? 'Đang cập nhật...' : 'Xác nhận đặt lại mật khẩu'}</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => {
                setStep('request');
                setError('');
              }}
            >
              Xin lại liên kết mới
            </button>

            <Link to="/dang-nhap" className="btn btn-secondary btn-full">
              <ArrowLeft size={18} />
              <span>Về đăng nhập</span>
            </Link>
          </form>
        )}
      </main>
    </div>
  );
}
