import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';

// HN5-1232: Thiết kế UI Đăng nhập, Đăng ký, Đăng xuất (Figma VH-01 / Đăng xuất quản trị 98:931)
export default function AdminLogoutPage() {
  const navigate = useNavigate();

  return (
    <AdminLayout
      activeMenu="logout"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Phiên làm việc & Đăng xuất"
      roleLabel="Quản trị viên"
      userLabel="Hà · Quản trị viên"
    >
      <h1 className="admin-page-title">Kết thúc phiên làm việc quản trị</h1>

      <div className="admin-edit-grid">
        <section className="white-card" style={{ padding: '28px' }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
            Bạn có chắc chắn muốn đăng xuất khỏi cổng quản trị HACT.?
          </h2>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)', lineHeight: 1.6 }}>
            Mọi thay đổi đã lưu trên đơn hàng, tồn kho SKU, danh mục và cấu hình Trợ lý AI đều đã
            được đồng bộ an toàn. Sau khi đăng xuất, bạn cần xác thực lại để truy cập không gian vận
            hành.
          </p>

          <div className="admin-header-actions" style={{ marginTop: '6px' }}>
            <Link to="/quan-tri" className="btn btn-secondary">
              Ở lại trang quản trị
            </Link>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate('/quan-tri/dang-nhap')}
            >
              Xác nhận đăng xuất
            </button>
          </div>
        </section>

        <aside className="white-card" style={{ padding: '28px', gap: '10px' }}>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '18px', fontWeight: 700 }}>
            Thông tin phiên đăng nhập
          </h2>
          <p className="session-info-line">• Nhân sự: Hà · Quản trị viên</p>
          <p className="session-info-line">• Email nội bộ: ha.admin@hact.vn</p>
          <p className="session-info-line">• Bắt đầu phiên: 08:30 · 18/12/2026</p>
          <p className="session-info-line">• Thao tác trong ca: Duyệt 12 đơn, cập nhật 2 SKU</p>
          <p className="session-info-line">• Trạng thái bảo mật: Phiên hợp lệ (HTTPS)</p>
        </aside>
      </div>
    </AdminLayout>
  );
}
