import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Heart, User } from 'lucide-react';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1131: Thiết kế giao diện đơn hàng và chi tiết đơn hàng (Figma MH-04 / Danh sách đơn mua)
export default function OrdersPage() {
  const { orders } = useStore();
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const customerOrders = previewEmpty ? [] : orders.filter((o) => o.channel === 'Website');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="store-header">
        <div className="container store-header-inner">
          <Link to="/" className="brand-logo brand-logo--crimson">
            HACT.
          </Link>

          <div className="header-actions">
            <Link to="/" className="btn btn-secondary btn-sm">
              <User size={16} />
              <span>Tài khoản</span>
            </Link>
            <Link to="/don-mua" className="btn btn-secondary btn-sm">
              <Box size={16} />
              <span>Đơn mua</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="orders-page-bg" style={{ flex: 1 }}>
        <div className="orders-center-wrap">
          <p className="eyebrow-crimson">TÀI KHOẢN  /  ĐƠN MUA</p>
          <h1 className="page-title-lg" style={{ marginBottom: '4px' }}>
            Đơn mua
          </h1>

          <div className="white-card">
            <div className="account-tabs">
              <Link to="/" className="account-tab">
                <User size={18} />
                <span>Hồ sơ</span>
              </Link>
              <div className="account-tab active">
                <Box size={18} />
                <span>Đơn mua</span>
              </div>
              <Link to="/danh-muc" className="account-tab">
                <Heart size={18} />
                <span>Yêu thích</span>
              </Link>
            </div>

            {customerOrders.length === 0 ? (
              <div style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <strong style={{ fontSize: '18px' }}>Chưa có đơn hàng nào</strong>
                <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                  Tài khoản của bạn chưa phát sinh đơn hàng trên website HACT.
                </p>
                <Link to="/danh-muc" className="btn btn-primary btn-full">
                  Khám phá sản phẩm ngay
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() => setPreviewEmpty(false)}
                >
                  Quay lại danh sách có đơn
                </button>
              </div>
            ) : (
              <>
                {customerOrders.map((order) => (
                  <div
                    key={order.code}
                    style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '4px' }}
                  >
                    <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>{order.code}</h2>
                    <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-text)' }}>
                      {order.date} · {formatVND(order.total)} · {order.status}
                    </p>
                    <Link
                      to={`/don-mua/${order.code}`}
                      className="btn btn-primary btn-full"
                    >
                      Xem chi tiết
                    </Link>
                  </div>
                ))}

                <button
                  type="button"
                  className="btn btn-secondary btn-full"
                  onClick={() => setPreviewEmpty(true)}
                >
                  Xem tài khoản chưa có đơn
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
