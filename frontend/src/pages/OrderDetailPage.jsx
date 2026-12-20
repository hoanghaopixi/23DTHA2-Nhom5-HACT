import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CreditCard, MapPin, Package } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../utils/format';
import { fetchOrderByCode, mapApiOrderToUi } from '../services/api';
import {
  getOrderStatusStyle,
  getPaymentStatusStyle,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// HN5-1082: Xem chi tiết, lịch sử và tiến trình trạng thái đơn hàng (Figma MH-04 / Đơn đã đặt)
export default function OrderDetailPage() {
  const { maDon } = useParams();
  const { orders, loading: storeLoading, getVariantBySku } = useStore();
  const [fetchedOrder, setFetchedOrder] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const orderFromStore = useMemo(
    () => orders.find((o) => o.code === maDon) || null,
    [orders, maDon]
  );

  useEffect(() => {
    if (!maDon) return;
    let cancelled = false;
    setFetching(true);
    setFetchError('');
    fetchOrderByCode(maDon)
      .then((raw) => {
        if (!cancelled) setFetchedOrder(mapApiOrderToUi(raw));
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchedOrder(null);
          setFetchError(
            err.status === 404
              ? `Không tìm thấy đơn hàng ${maDon}.`
              : err.message
          );
        }
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [maDon]);

  const order = fetchedOrder || orderFromStore;

  const resolveItemImage = (item) => {
    const live = getVariantBySku(item.sku);
    return live?.variant?.image || live?.product?.image || item.image;
  };

  if (!order) {
    return (
      <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false}>
        <div className="page-narrow">
          <div style={{ marginBottom: '12px' }}>
            <Link to="/don-mua" className="back-nav-link">
              <ArrowLeft size={16} />
              <span>Quay lại danh sách đơn mua</span>
            </Link>
          </div>
          <div className="empty-state-box">
            <Package size={36} color="var(--color-muted)" />
            <h2 style={{ margin: 0, fontSize: '20px' }}>
              {storeLoading || fetching
                ? `Đang tải thông tin đơn ${maDon}...`
                : fetchError || `Không tìm thấy đơn hàng ${maDon}`}
            </h2>
            <Link to="/don-mua" className="btn btn-primary">
              Về danh sách đơn mua
            </Link>
          </div>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false}>
      <div className="page-narrow">
        <div style={{ marginBottom: '12px' }}>
          <Link to="/don-mua" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Quay lại lịch sử đơn mua</span>
          </Link>
        </div>

        <p className="eyebrow-crimson" style={{ marginBottom: '10px' }}>
          <Link to="/don-mua">TÀI KHOẢN / ĐƠN MUA</Link>
        </p>

        <div className="admin-page-header" style={{ marginBottom: '8px' }}>
          <h1 className="page-title-lg" style={{ margin: 0 }}>
            Đơn {order.code}
          </h1>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="status-pill" style={getOrderStatusStyle(order.status)}>
              {order.status}
            </span>
            <span className="status-pill" style={getPaymentStatusStyle(order.paymentStatus)}>
              {order.paymentStatus}
            </span>
          </div>
        </div>

        <p style={{ margin: '0 0 24px 0', color: 'var(--color-muted)', fontSize: '15px' }}>
          Đặt lúc {order.time} · {order.date} · Kênh: {order.channel}
        </p>

        <div className="two-col-summary">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Tiến trình & lịch sử trạng thái đơn */}
            <div className="white-card" style={{ gap: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                Trạng thái đơn hàng: {order.status}
              </h2>

              <div className="timeline-list">
                {order.timeline.map((step, idx) => (
                  <div
                    key={idx}
                    className={`timeline-step ${
                      step.cancelled
                        ? 'active-crimson'
                        : step.done
                        ? 'active'
                        : ''
                    }`}
                  >
                    <span className="timeline-dot" />
                    <span>
                      {step.time ? `${step.time} · ${step.label}` : step.label}
                    </span>
                  </div>
                ))}
              </div>

              <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: 'var(--color-muted)' }}>
                Trạng thái thanh toán: <strong style={{ color: 'var(--color-text)' }}>{order.paymentStatus}</strong>
              </p>
            </div>

            {/* Thông tin nhận hàng */}
            <div className="white-card" style={{ gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={17} color="var(--color-primary)" />
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                  Thông tin giao nhận
                </h2>
              </div>
              <div className="kv-row">
                <span className="kv-key">Người nhận</span>
                <span className="kv-val">{order.customerName}</span>
              </div>
              {order.phone && (
                <div className="kv-row">
                  <span className="kv-key">Số điện thoại</span>
                  <span className="kv-val">{order.phone}</span>
                </div>
              )}
              <div className="kv-row">
                <span className="kv-key">Địa chỉ giao hàng</span>
                <span className="kv-val" style={{ textAlign: 'right' }}>
                  {order.address}
                </span>
              </div>
              {order.note && (
                <div className="kv-row">
                  <span className="kv-key">Ghi chú</span>
                  <span className="kv-val" style={{ textAlign: 'right' }}>
                    {order.note}
                  </span>
                </div>
              )}
            </div>

            {/* Danh sách sản phẩm */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                Sản phẩm đã đặt ({order.items.length})
              </h2>
              {order.items.map((item) => (
                <div key={item.sku} className="surface-card cart-item-card">
                  <Link to={item.productId ? `/san-pham/${item.productId}` : '/danh-muc'}>
                    <img
                      src={resolveItemImage(item)}
                      alt={item.name}
                      className="cart-item-thumb"
                    />
                  </Link>
                  <div className="cart-item-body">
                    <div className="cart-item-top">
                      <Link
                        to={item.productId ? `/san-pham/${item.productId}` : '/danh-muc'}
                        className="cart-item-name"
                      >
                        {item.name}
                      </Link>
                      <strong>
                        {formatVND(item.lineTotal ?? item.quantity * item.unitPrice)}
                      </strong>
                    </div>
                    <p className="cart-item-meta">
                      {item.sku} · {item.color} / {item.size}
                    </p>
                    <p className="cart-item-meta">
                      {item.quantity} × {formatVND(item.unitPrice)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="summary-card">
            <h2 className="summary-card-title">Tóm tắt đơn</h2>

            <div className="summary-row">
              <span style={{ color: 'var(--color-muted)' }}>Tạm tính</span>
              <strong>{formatVND(order.subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span style={{ color: 'var(--color-muted)' }}>
                Giảm giá{order.voucherCode ? ` (${order.voucherCode})` : ''}
              </span>
              <strong>
                {order.discount > 0 ? `-${formatVND(order.discount)}` : formatVND(0)}
              </strong>
            </div>
            <div className="summary-row summary-row--total">
              <span>Tổng phải trả</span>
              <span className="summary-total-price">{formatVND(order.total)}</span>
            </div>

            <Link
              to={`/ket-qua-thanh-toan?maDon=${encodeURIComponent(order.code)}`}
              className="btn btn-secondary btn-full"
              style={{ marginTop: '4px' }}
            >
              <CreditCard size={17} />
              <span>Xem kết quả thanh toán</span>
            </Link>

            <Link to="/" className="btn btn-primary btn-full">
              <ArrowLeft size={18} />
              <span>Về cửa hàng</span>
            </Link>
          </aside>
        </div>
      </div>
    </StoreLayout>
  );
}
