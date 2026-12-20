import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Package, Truck, XCircle } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import {
  apiAdminUpdateOrderStatus,
  fetchOrderByCode,
  mapApiOrderToUi,
} from '../services/api';
import {
  formatMissingEndpointNotice,
  getOrderStatusStyle,
  getPaymentStatusStyle,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// HN5-1182 & HN5-1186: Chi tiết đơn hàng vận hành, kiểm tra tồn kho SKU, nút giao hàng & hủy đơn
export default function AdminOrderDetailPage() {
  const { maDon } = useParams();
  const {
    orders,
    loading: storeLoading,
    getVariantBySku,
    refreshStoreData,
  } = useStore();

  const [fetchedOrder, setFetchedOrder] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [fetchError, setFetchError] = useState('');

  const [busyAction, setBusyAction] = useState('');
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const orderFromStore = useMemo(
    () => orders.find((o) => o.code === maDon) || null,
    [orders, maDon]
  );

  const loadOrder = async () => {
    if (!maDon) return;
    setFetching(true);
    setFetchError('');
    try {
      const raw = await fetchOrderByCode(maDon);
      setFetchedOrder(mapApiOrderToUi(raw));
    } catch (err) {
      setFetchedOrder(null);
      setFetchError(
        err.status === 404 ? `Không tìm thấy đơn hàng ${maDon}.` : err.message
      );
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [maDon]);

  const order = fetchedOrder || orderFromStore;

  const stockChecks = useMemo(() => {
    if (!order) return [];
    return (order.items || []).map((item) => {
      const liveVariant = getVariantBySku(item.sku)?.variant;
      const currentStock =
        liveVariant && typeof liveVariant.stock === 'number'
          ? liveVariant.stock
          : null;
      const enough = currentStock === null ? true : currentStock >= item.quantity;
      return { ...item, currentStock, enough };
    });
  }, [order, getVariantBySku]);

  const hasStockShortage = stockChecks.some((i) => !i.enough);

  const handleUpdateStatus = async (nextStatusEnum, actionLabel, reason = '') => {
    if (!order) return;
    setError('');
    setNotice('');
    setBusyAction(nextStatusEnum);
    try {
      const res = await apiAdminUpdateOrderStatus(order.code, nextStatusEnum, reason);
      setNotice(
        res?.message || `Đã cập nhật trạng thái đơn ${order.code}: ${actionLabel}.`
      );
      setShowCancelConfirm(false);
      setCancelReason('');
      await Promise.all([refreshStoreData(), loadOrder()]);
    } catch (err) {
      setError(
        formatMissingEndpointNotice(
          `PATCH /api/quan-tri/don-hang/${order.code}/trang-thai`,
          err
        )
      );
    } finally {
      setBusyAction('');
    }
  };

  if (!order) {
    return (
      <AdminLayout
        activeMenu="orders"
        breadcrumb="HACT.  /  Vận hành cửa hàng  /  Chi tiết đơn hàng"
      >
        <Link to="/quan-tri/don-hang" className="back-nav-link">
          <ArrowLeft size={16} />
          <span>Quay lại bảng đơn hàng</span>
        </Link>
        <div className="empty-state-box">
          <Package size={36} color="var(--color-muted)" />
          <h2 style={{ margin: 0, fontSize: '20px' }}>
            {storeLoading || fetching
              ? `Đang tải chi tiết đơn ${maDon}...`
              : fetchError || `Không tìm thấy đơn hàng ${maDon}`}
          </h2>
          <Link to="/quan-tri/don-hang" className="btn btn-primary">
            Về danh sách đơn hàng
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const canConfirm = order.rawStatus === 'CHO_XAC_NHAN';
  const canShip = order.rawStatus === 'DA_XAC_NHAN';
  const canDeliver = order.rawStatus === 'DANG_GIAO';
  const canCancel = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_GIAO'].includes(
    order.rawStatus
  );

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb={`HACT.  /  Vận hành cửa hàng  /  Đơn ${order.code}`}
    >
      <Link to="/quan-tri/don-hang" className="back-nav-link">
        <ArrowLeft size={16} />
        <span>Quay lại bảng đơn hàng</span>
      </Link>

      <div className="admin-page-header">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h1 className="admin-page-title">Đơn {order.code}</h1>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="status-pill" style={getOrderStatusStyle(order.status)}>
              {order.status}
            </span>
            <span className="status-pill" style={getPaymentStatusStyle(order.paymentStatus)}>
              {order.paymentStatus}
            </span>
            <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
              {order.time} · {order.date}
            </span>
          </div>
        </div>

        {/* HN5-1186: Nút xác nhận, giao hàng và hủy đơn */}
        <div className="admin-header-actions">
          {canConfirm && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={Boolean(busyAction) || hasStockShortage}
              title={
                hasStockShortage
                  ? 'Một số SKU trong đơn không đủ tồn kho để xác nhận'
                  : undefined
              }
              onClick={() => handleUpdateStatus('DA_XAC_NHAN', 'Đã xác nhận')}
            >
              <Check size={16} />
              <span>
                {busyAction === 'DA_XAC_NHAN' ? 'Đang xác nhận...' : 'Xác nhận đơn'}
              </span>
            </button>
          )}

          {canShip && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={Boolean(busyAction)}
              onClick={() => handleUpdateStatus('DANG_GIAO', 'Đang giao hàng')}
            >
              <Truck size={16} />
              <span>
                {busyAction === 'DANG_GIAO' ? 'Đang cập nhật...' : 'Giao hàng'}
              </span>
            </button>
          )}

          {canDeliver && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={Boolean(busyAction)}
              onClick={() =>
                handleUpdateStatus('GIAO_THANH_CONG', 'Giao thành công')
              }
            >
              <Check size={16} />
              <span>
                {busyAction === 'GIAO_THANH_CONG'
                  ? 'Đang cập nhật...'
                  : 'Xác nhận giao thành công'}
              </span>
            </button>
          )}

          {canCancel && (
            <button
              type="button"
              className="btn btn-outline-danger"
              disabled={Boolean(busyAction)}
              onClick={() => {
                setShowCancelConfirm((v) => !v);
                setError('');
              }}
            >
              <XCircle size={16} />
              <span>Hủy đơn</span>
            </button>
          )}
        </div>
      </div>

      {notice && <div className="notice-success-bar">{notice}</div>}
      {error && (
        <div className="toast-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setError('')}
          >
            Đóng
          </button>
        </div>
      )}

      {showCancelConfirm && canCancel && (
        <div className="white-card zoom-pop" style={{ borderColor: 'var(--color-primary)' }}>
          <strong style={{ color: 'var(--color-primary)', fontSize: '16px' }}>
            Xác nhận hủy đơn hàng {order.code}
          </strong>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
            Thao tác này sẽ chuyển đơn sang trạng thái <strong>Đã hủy</strong> và hoàn lại tồn kho nếu đã trừ.
          </p>
          <div className="form-field">
            <label className="form-label" htmlFor="detail-cancel-reason">
              Lý do hủy đơn (tùy chọn)
            </label>
            <input
              id="detail-cancel-reason"
              className="form-input"
              placeholder="Nhập lý do hủy đơn..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={Boolean(busyAction)}
              onClick={() => {
                setShowCancelConfirm(false);
                setCancelReason('');
              }}
            >
              Đóng
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={Boolean(busyAction)}
              onClick={() => handleUpdateStatus('DA_HUY', 'Đã hủy', cancelReason)}
            >
              <XCircle size={15} />
              <span>
                {busyAction === 'DA_HUY' ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
              </span>
            </button>
          </div>
        </div>
      )}

      <div className="order-info-grid">
        <div className="white-card" style={{ gap: '10px' }}>
          <div className="kv-row">
            <span className="kv-key">Khách hàng</span>
            <span className="kv-val">{order.customerName}</span>
          </div>
          {order.phone && (
            <div className="kv-row">
              <span className="kv-key">Số điện thoại</span>
              <span className="kv-val">{order.phone}</span>
            </div>
          )}
          <div className="kv-row">
            <span className="kv-key">Nguồn bán</span>
            <span className="kv-val">{order.channel}</span>
          </div>
          <div className="kv-row">
            <span className="kv-key">Cách ghi nhận</span>
            <span className="kv-val">{order.sourceMethod}</span>
          </div>
          {order.externalCode && (
            <div className="kv-row">
              <span className="kv-key">Mã đơn ngoài</span>
              <span className="kv-val">{order.externalCode}</span>
            </div>
          )}
          <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--color-muted)' }}>
            Nhận hàng: {order.address}
          </p>
          {order.note && (
            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: 'var(--color-muted)' }}>
              Ghi chú: {order.note}
            </p>
          )}
        </div>

        <div className="white-card" style={{ gap: '10px' }}>
          <div className="kv-row">
            <span className="kv-key">Tạm tính</span>
            <span className="kv-val">{formatVND(order.subtotal)}</span>
          </div>
          {order.discount > 0 && (
            <div className="kv-row">
              <span className="kv-key">{order.voucherCode || 'Giảm giá'}</span>
              <span className="kv-val">-{formatVND(order.discount)}</span>
            </div>
          )}
          <div className="kv-row">
            <span className="kv-key">Tổng thanh toán</span>
            <span className="kv-val summary-total-price">{formatVND(order.total)}</span>
          </div>
          <p style={{ margin: '4px 0 0 0', fontSize: '14px', fontWeight: 700 }}>
            Thanh toán: {order.paymentStatus}
          </p>
        </div>
      </div>

      {/* Chi tiết SKU + Kiểm tra tồn kho thực tế */}
      <div className="table-card" style={{ padding: '12px 20px' }}>
        <table className="data-table" style={{ minWidth: '620px' }}>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>SKU</th>
              <th>Số lượng</th>
              <th>Tồn kho hiện tại</th>
              <th>Đơn giá</th>
              <th style={{ textAlign: 'right' }}>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {stockChecks.map((item) => (
              <tr key={item.sku}>
                <td>
                  <strong>
                    {item.name} · {item.color} / {item.size}
                  </strong>
                </td>
                <td style={{ color: 'var(--color-muted)' }}>{item.sku}</td>
                <td>{item.quantity}</td>
                <td>
                  {item.currentStock === null ? (
                    <span style={{ color: 'var(--color-muted)', fontSize: '13px' }}>—</span>
                  ) : (
                    <span
                      className="status-pill"
                      style={
                        item.enough
                          ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                          : {
                              backgroundColor: 'var(--color-selected)',
                              color: 'var(--color-primary)',
                            }
                      }
                    >
                      {item.enough
                        ? `Đủ hàng (còn ${item.currentStock})`
                        : `Thiếu hàng (còn ${item.currentStock})`}
                    </span>
                  )}
                </td>
                <td>{formatVND(item.unitPrice)}</td>
                <td style={{ textAlign: 'right', fontWeight: 600 }}>
                  {formatVND(item.lineTotal ?? item.quantity * item.unitPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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

      <div className="admin-header-actions">
        <Link to="/quan-tri/don-hang/cho-xu-ly" className="btn btn-secondary">
          <Clock size={16} />
          <span>Về đơn web chờ xử lý</span>
        </Link>
        <Link to="/quan-tri/don-hang" className="btn btn-secondary">
          <span>Về danh sách đơn đa kênh</span>
        </Link>
      </div>
    </AdminLayout>
  );
}
