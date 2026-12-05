import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

// HN5-1232: Thiết kế UI Đăng nhập, Đăng ký, Đăng xuất (Figma VH-01 / Đăng nhập quản trị 98:993)
export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('ha.admin@hact.vn');
  const [password, setPassword] = useState('123456');
  const [workspaceRole, setWorkspaceRole] = useState('Quản trị viên toàn hệ thống');

  const handleSubmit = (e) => {
    e.preventDefault();
    navigate('/quan-tri');
  };

  return (
    <div className="admin-login-shell page-zoom-enter">
      <section className="admin-login-brand">
        <div className="admin-workspace-logo">HACT. WORKSPACE</div>
        <h1 className="admin-workspace-heading">
          Hệ thống vận hành &amp; quản trị bán lẻ đa kênh
        </h1>
        <div className="admin-workspace-photo">
          <img src="/images/hero-somi.png" alt="HACT Workspace" />
        </div>
        <p className="admin-workspace-caption">
          Đồng bộ đơn hàng Website · Cửa hàng · Tồn kho SKU · Trợ lý AI
        </p>
      </section>

      <section className="admin-login-panel">
        <form className="white-card admin-login-card" onSubmit={handleSubmit}>
          <p className="eyebrow-crimson">CỔNG QUẢN TRỊ NỘI BỘ</p>
          <h2 style={{ margin: 0, fontSize: '28px', fontWeight: 700 }}>
            Đăng nhập vận hành
          </h2>

          <div className="form-field">
            <label className="form-label" htmlFor="admin-email">
              Địa chỉ email nhân sự:
            </label>
            <input
              id="admin-email"
              type="email"
              className="form-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="admin-pass">
              Mật khẩu hệ thống:
            </label>
            <input
              id="admin-pass"
              type="password"
              className="form-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="admin-role">
              Phân hệ truy cập mặc định:
            </label>
            <select
              id="admin-role"
              className="form-input"
              value={workspaceRole}
              onChange={(e) => setWorkspaceRole(e.target.value)}
            >
              <option value="Quản trị viên toàn hệ thống">Quản trị viên toàn hệ thống</option>
              <option value="Nhân viên vận hành đơn hàng">Nhân viên vận hành đơn hàng</option>
            </select>
          </div>

          <div className="admin-login-actions">
            <Link to="/" className="btn btn-secondary">
              ← Về cửa hàng công khai
            </Link>
            <button type="submit" className="btn btn-primary">
              Đăng nhập quản trị
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
