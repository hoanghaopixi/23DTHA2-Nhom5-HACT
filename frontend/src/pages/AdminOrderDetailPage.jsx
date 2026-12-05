import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1131: Thiết kế giao diện đơn hàng và chi tiết đơn hàng (Figma VH-02 / Chi tiết đơn)
export default function AdminOrderDetailPage() {
  const { maDon } = useParams();
  const { orders } = useStore();
  const [actionBanner, setActionBanner] = useState('');

  const order = useMemo(
    () => orders.find((o) => o.code === maDon) || orders[0],
    [orders, maDon]
  );

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng"
      roleLabel="Nhân viên"
      userLabel="Linh · Nhân viên"
      staffMode
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h1 className="admin-page-title">Đơn {order.code}</h1>
        <span className="status-pill">{order.status}</span>
      </div>

      {actionBanner && <div className="toast-banner">{actionBanner}</div>}

      <div className="order-info-grid">
        <div className="white-card" style={{ gap: '10px' }}>
          <div className="kv-row">
            <span className="kv-key">Khách hàng</span>
            <span className="kv-val">{order.customerName}</span>
          </div>
          <div className="kv-row">
            <span className="kv-key">Nguồn bán</span>
            <span className="kv-val">{order.channel}</span>
          </div>
          <div className="kv-row">
            <span className="kv-key">Cách ghi nhận</span>
            <span className="kv-val">{order.sourceMethod}</span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--color-muted)' }}>
            Nhận hàng: {order.address}
          </p>
        </div>

        <div className="white-card" style={{ gap: '10px' }}>
          <div className="kv-row">
            <span className="kv-key">Tạm tính</span>
            <span className="kv-val">{formatVND(order.subtotal)}</span>
          </div>
          {order.voucherCode && (
            <div className="kv-row">
              <span className="kv-key">{order.voucherCode}</span>
              <span className="kv-val">-{formatVND(order.discount)}</span>
            </div>
          )}
          <div className="kv-row">
            <span className="kv-key">Tổng thanh toán</span>
            <span className="kv-val">{formatVND(order.total)}</span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '14px', fontWeight: 700 }}>
            {order.paymentStatus}
          </p>
        </div>
      </div>

      <div className="table-card" style={{ padding: '12px 20px' }}>
        <table className="data-table" style={{ minWidth: '580px' }}>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>SKU</th>
              <th>Số lượng</th>
              <th>Đơn giá</th>
              <th style={{ textAlign: 'right' }}>Tổng</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.sku}>
                <td>
                  <strong>
                    {item.name} · {item.color} / {item.size}
                  </strong>
                </td>
                <td style={{ color: 'var(--color-muted)' }}>{item.sku}</td>
                <td>{item.quantity}</td>
                <td>{formatVND(item.unitPrice)}</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>
                  {formatVND(item.quantity * item.unitPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="admin-header-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() =>
            setActionBanner(`Xác nhận đơn ${order.code}: giao dịch trừ tồn kho sẽ gắn API ở Sprint 5.`)
          }
        >
          <Check size={16} />
          <span>Xác nhận đơn</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() =>
            setActionBanner('Tồn kho hiện tại SM01-TR-M: 5 chiếc (đủ hàng để xác nhận đơn).')
          }
        >
          Xem tồn trước xác nhận
        </button>
      </div>

      <section className="white-card">
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Tiến trình đơn</h2>
        <div className="timeline-list">
          {order.timeline.map((step, idx) => (
            <div
              key={idx}
              className={`timeline-step ${step.done ? 'active-crimson' : ''}`}
            >
              <span className="timeline-dot" />
              <span>
                {step.time ? `${step.time} · ${step.adminLabel}` : step.adminLabel}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div>
        <Link to="/quan-tri/don-hang" className="btn btn-secondary">
          Về đơn web chờ xác nhận
        </Link>
      </div>
    </AdminLayout>
  );
}
