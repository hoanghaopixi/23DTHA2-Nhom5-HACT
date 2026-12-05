import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { useAuth } from '../context/AuthContext';

export default function AdminLogoutPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const stayPath = user?.vaitro === 'NHAN_VIEN' ? '/quan-tri/don-hang' : '/quan-tri';

  const handleConfirmLogout = async () => {
    await logout();
    navigate('/quan-tri/dang-nhap', { replace: true });
  };

  return (
    <AdminLayout activeMenu="logout" breadcrumb="HACT.  /  Đăng xuất">
      <h1 className="admin-page-title">Đăng xuất</h1>

      <div className="admin-edit-grid">
        <section className="white-card" style={{ padding: '28px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
            Bạn muốn đăng xuất khỏi tài khoản này?
          </h2>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
            Bạn sẽ cần đăng nhập lại để tiếp tục quản lý cửa hàng.
          </p>

          <div className="admin-header-actions" style={{ marginTop: '6px' }}>
            <Link to={stayPath} className="btn btn-secondary">
              Hủy
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleConfirmLogout}
            >
              Đăng xuất
            </button>
          </div>
        </section>

        <aside className="white-card" style={{ padding: '28px', gap: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Tài khoản hiện tại</h2>
          <p className="session-info-line">
            {user?.hoten} ({user?.vaitro === 'NHAN_VIEN' ? 'Nhân viên' : 'Quản trị viên'})
          </p>
          <p className="session-info-line">{user?.email}</p>
        </aside>
      </div>
    </AdminLayout>
  );
}
