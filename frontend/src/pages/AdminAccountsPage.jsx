import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import {
  apiAdminCreateAccount,
  apiAdminGetAccounts,
  apiAdminUpdateAccountRole,
  apiAdminUpdateAccountStatus,
} from '../services/api';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  QUAN_TRI: 'Quản trị viên',
  NHAN_VIEN: 'Nhân viên vận hành',
  KHACH_HANG: 'Khách hàng',
};

// HN5-1140: Tạo trang quản lý tài khoản (Figma VH-10 / Tài khoản và quyền 6:7454)
export default function AdminAccountsPage() {
  const { user, isAuthenticated } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAcc, setNewAcc] = useState({
    hoten: '',
    email: '',
    matkhau: '123456',
    vaitro: 'NHAN_VIEN',
  });

  const loadAccounts = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiAdminGetAccounts();
      setAccounts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadAccounts();
    } else {
      setLoading(false);
      setError('Vui lòng đăng nhập bằng tài khoản Quản trị viên để quản lý tài khoản.');
    }
  }, [isAuthenticated]);

  const handleToggleLock = async (acc) => {
    const nextStatus = acc.trangthai === 'HOAT_DONG' ? 'BI_KHOA' : 'HOAT_DONG';
    const actionLabel = nextStatus === 'BI_KHOA' ? 'khóa' : 'mở khóa';
    if (!window.confirm(`Xác nhận ${actionLabel} tài khoản "${acc.hoten}" (${acc.email})?`)) {
      return;
    }
    try {
      setError('');
      const res = await apiAdminUpdateAccountStatus(acc.manguoidung, nextStatus);
      setNotice(res.message);
      loadAccounts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleChangeRole = async (acc, vaitro) => {
    try {
      setError('');
      await apiAdminUpdateAccountRole(acc.manguoidung, vaitro);
      setNotice(`Đã cập nhật vai trò cho ${acc.hoten}.`);
      loadAccounts();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      setError('');
      await apiAdminCreateAccount(newAcc);
      setNotice(`Đã cấp tài khoản mới cho ${newAcc.hoten}.`);
      setNewAcc({ hoten: '', email: '', matkhau: '123456', vaitro: 'NHAN_VIEN' });
      setShowAddForm(false);
      loadAccounts();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AdminLayout
      activeMenu="accounts"
      breadcrumb="HACT.  /  Vận hành cửa hàng"
    >
      <div className="admin-page-header">
        <h1 className="admin-page-title">Tài khoản và quyền</h1>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAddForm((v) => !v)}
          disabled={!isAuthenticated || user?.vaitro !== 'QUAN_TRI'}
        >
          {showAddForm ? 'Đóng biểu mẫu' : 'Thêm tài khoản'}
        </button>
      </div>

      {notice && <div className="notice-success-bar">{notice}</div>}
      {error && (
        <div className="toast-banner">
          <span>{error}</span>
          {!isAuthenticated && (
            <Link to="/quan-tri/dang-nhap" className="btn btn-primary btn-sm">
              Đăng nhập quản trị
            </Link>
          )}
        </div>
      )}

      {showAddForm && (
        <form className="white-card zoom-pop" onSubmit={handleCreateAccount}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
            Cấp tài khoản &amp; Phân quyền mới
          </h2>
          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label">Họ tên</label>
              <input
                className="form-input"
                value={newAcc.hoten}
                onChange={(e) => setNewAcc({ ...newAcc, hoten: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Email đăng nhập</label>
              <input
                type="email"
                className="form-input"
                value={newAcc.email}
                onChange={(e) => setNewAcc({ ...newAcc, email: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Mật khẩu khởi tạo</label>
              <input
                type="password"
                className="form-input"
                value={newAcc.matkhau}
                onChange={(e) => setNewAcc({ ...newAcc, matkhau: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Vai trò hệ thống</label>
              <select
                className="form-input"
                value={newAcc.vaitro}
                onChange={(e) => setNewAcc({ ...newAcc, vaitro: e.target.value })}
              >
                <option value="NHAN_VIEN">Nhân viên vận hành</option>
                <option value="QUAN_TRI">Quản trị viên</option>
                <option value="KHACH_HANG">Khách hàng</option>
              </select>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowAddForm(false)}
            >
              Hủy
            </button>
            <button type="submit" className="btn btn-primary">
              Lưu tài khoản
            </button>
          </div>
        </form>
      )}

      <div className="table-card">
        {loading ? (
          <p style={{ margin: '12px 0', color: 'var(--color-muted)' }}>Đang tải danh sách tài khoản...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Tên tài khoản</th>
                <th>Email đăng nhập</th>
                <th>Vai trò hệ thống</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((acc) => {
                const isLocked = acc.trangthai === 'BI_KHOA';
                const isSelf = user?.manguoidung === acc.manguoidung;
                return (
                  <tr key={acc.manguoidung}>
                    <td>
                      <strong>{acc.hoten}</strong>
                    </td>
                    <td>{acc.email}</td>
                    <td>
                      <select
                        className="form-input"
                        style={{ minHeight: '36px', padding: '4px 10px', width: 'auto' }}
                        value={acc.vaitro}
                        disabled={isSelf}
                        title={isSelf ? 'Không thể tự thay đổi vai trò của tài khoản đang đăng nhập' : undefined}
                        onChange={(e) => handleChangeRole(acc, e.target.value)}
                      >
                        {Object.entries(ROLE_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={
                          isLocked
                            ? { backgroundColor: 'var(--color-selected)', color: 'var(--color-primary)' }
                            : { backgroundColor: '#eef6ef', color: '#1b5e20' }
                        }
                      >
                        {isLocked ? 'Bị khóa' : 'Hoạt động'}
                      </span>
                    </td>
                    <td>
                      <div className="table-actions-cell">
                        <button
                          type="button"
                          className={`btn btn-sm ${isLocked ? 'btn-primary' : 'btn-secondary'}`}
                          disabled={isSelf}
                          title={isSelf ? 'Không thể tự khóa tài khoản đang đăng nhập' : undefined}
                          onClick={() => handleToggleLock(acc)}
                        >
                          {isLocked ? 'Mở khóa' : 'Khóa'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
}
