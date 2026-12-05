import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1131: Thiết kế giao diện đơn hàng và chi tiết đơn hàng (Figma VH-02 / Quản lý đơn hàng đa kênh)
export default function AdminOrdersPage() {
  const { orders } = useStore();
  const [notice, setNotice] = useState('');

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Quản lý đơn hàng đa kênh"
      roleLabel="Quản trị viên"
      userLabel="Hà · Quản trị viên"
    >
      <div className="admin-page-header">
        <h1 className="admin-page-title">Quản lý đơn hàng đa kênh</h1>

        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              setNotice('Chức năng nhập đơn Excel/CSV sẽ được triển khai ở Sprint 5.')
            }
          >
            Nhập đơn từ tệp
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              setNotice('Chức năng thêm đơn thủ công sẽ được triển khai ở Sprint 5.')
            }
          >
            Thêm đơn thủ công
          </button>
        </div>
      </div>

      {notice && (
        <div className="toast-banner">
          <span>{notice}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setNotice('')}
          >
            Đóng
          </button>
        </div>
      )}

      <div className="kpi-grid-4">
        <div className="kpi-card">
          <span className="kpi-label">Chờ xác nhận</span>
          <span className="kpi-value">1 đơn (Website)</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Đang giao hàng</span>
          <span className="kpi-value">2 đơn</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Giao thành công</span>
          <span className="kpi-value">14 đơn</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Doanh thu hôm nay</span>
          <span className="kpi-value">1.167.000 ₫</span>
        </div>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mã đơn hàng</th>
              <th>Thời điểm</th>
              <th>Khách hàng</th>
              <th>Nguồn bán</th>
              <th>Trạng thái</th>
              <th>Thanh toán</th>
              <th>Tổng tiền</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.code}>
                <td>
                  <strong>{order.code}</strong>
                </td>
                <td>{order.shortTime}</td>
                <td>{order.customerName}</td>
                <td>{order.channel}</td>
                <td>{order.status}</td>
                <td>{order.paymentStatus}</td>
                <td>{formatVND(order.total)}</td>
                <td>
                  <div className="table-actions-cell">
                    <Link
                      to={`/quan-tri/don-hang/${order.code}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Xem
                    </Link>
                    <Link
                      to={`/quan-tri/don-hang/${order.code}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Sửa
                    </Link>
                    {order.status === 'Chờ xác nhận' && (
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        onClick={() =>
                          setNotice(`Yêu cầu hủy đơn ${order.code} (xử lý API ở Sprint 5).`)
                        }
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
