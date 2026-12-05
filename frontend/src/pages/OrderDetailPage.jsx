import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1131: Thiết kế giao diện đơn hàng và chi tiết đơn hàng (Figma MH-04 / Đơn đã đặt)
export default function OrderDetailPage() {
  const { maDon } = useParams();
  const { orders } = useStore();

  const order = useMemo(
    () => orders.find((o) => o.code === maDon) || orders[0],
    [orders, maDon]
  );

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false}>
      <div className="page-narrow">
        <p className="eyebrow-crimson" style={{ marginBottom: '12px' }}>
          <Link to="/don-mua">TÀI KHOẢN / ĐƠN MUA</Link>
        </p>
        <h1 className="page-title-lg" style={{ marginBottom: '8px' }}>
          Đơn {order.code}
        </h1>
        <p style={{ margin: '0 0 24px 0', color: 'var(--color-muted)', fontSize: '15px' }}>
          {order.date} · {order.time} · {order.channel}
        </p>

        <div className="two-col-summary">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {order.items.map((item) => (
              <div key={item.sku} className="surface-card cart-item-card">
                <img src={item.image} alt={item.name} className="cart-item-thumb" />
                <div className="cart-item-body">
                  <p className="cart-item-name">{item.name}</p>
                  <p className="cart-item-meta">
                    {item.sku} · {item.color} / {item.size}
                  </p>
                  <p className="cart-item-meta">
                    {item.quantity} × {formatVND(item.unitPrice)}
                  </p>
                </div>
              </div>
            ))}

            <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>{order.status}</h2>

              <div className="timeline-list">
                {order.timeline.map((step, idx) => (
                  <div
                    key={idx}
                    className={`timeline-step ${step.done ? 'active' : ''}`}
                  >
                    <span className="timeline-dot" />
                    <span>
                      {step.time ? `${step.time} · ${step.label}` : step.label}
                    </span>
                  </div>
                ))}
              </div>

              <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: 'var(--color-muted)' }}>
                Thanh toán: {order.paymentStatus}
              </p>
            </div>
          </div>

          <aside className="summary-card">
            <h2 className="summary-card-title">Tóm tắt đơn</h2>

            <div className="summary-row">
              <span style={{ color: 'var(--color-muted)' }}>Tạm tính</span>
              <strong>{formatVND(order.subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span style={{ color: 'var(--color-muted)' }}>Giảm giá</span>
              <strong>
                {order.discount > 0 ? `-${formatVND(order.discount)}` : formatVND(0)}
              </strong>
            </div>
            <div className="summary-row summary-row--total">
              <span>Tổng phải trả</span>
              <span className="summary-total-price">{formatVND(order.total)}</span>
            </div>

            <Link to="/" className="btn btn-primary btn-full" style={{ marginTop: '4px' }}>
              <ArrowLeft size={18} />
              <span>Về cửa hàng</span>
            </Link>
          </aside>
        </div>
      </div>
    </StoreLayout>
  );
}
