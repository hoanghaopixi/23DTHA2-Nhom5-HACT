import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCircle2,
  Clock,
  Eye,
  FileSpreadsheet,
  FileUp,
  Plus,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import { apiAdminUpdateOrderStatus } from '../services/api';
import {
  formatMissingEndpointNotice,
  getOrderStatusStyle,
  getPaymentStatusStyle,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// HN5-1188: Tạo danh sách đơn web chờ xử lý (+ nút xác nhận, giao hàng và hủy đơn HN5-1186)
export default function AdminPendingWebOrdersPage() {
  const { orders, loading, getVariantBySku, refreshStoreData } = useStore();

  const [queueTab, setQueueTab] = useState('CHO_XAC_NHAN'); // 'CHO_XAC_NHAN' | 'DA_XAC_NHAN'
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [busyCode, setBusyCode] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const webPendingConfirm = useMemo(
    () =>
      orders.filter(
        (o) => o.rawChannel === 'WEBSITE' && o.rawStatus === 'CHO_XAC_NHAN'
      ),
    [orders]
  );

  const webConfirmedWaitingShip = useMemo(
    () =>
      orders.filter(
        (o) => o.rawChannel === 'WEBSITE' && o.rawStatus === 'DA_XAC_NHAN'
      ),
    [orders]
  );

  const activeQueue =
    queueTab === 'CHO_XAC_NHAN' ? webPendingConfirm : webConfirmedWaitingShip;

  const filteredQueue = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeQueue
      .filter((order) => {
        if (paymentFilter !== 'ALL' && order.rawPaymentStatus !== paymentFilter) {
          return false;
        }
        if (!q) return true;
        const matchSku = (order.items || []).some(
          (i) => i.sku?.toLowerCase().includes(q) || i.name?.toLowerCase().includes(q)
        );
        return (
          order.code?.toLowerCase().includes(q) ||
          order.customerName?.toLowerCase().includes(q) ||
          order.phone?.toLowerCase().includes(q) ||
          matchSku
        );
      })
      .sort((a, b) =>
        String(a.ngaydatRaw || a.code).localeCompare(String(b.ngaydatRaw || b.code))
      );
  }, [activeQueue, searchTerm, paymentFilter]);

  const paidPendingCount = useMemo(
    () =>
      webPendingConfirm.filter((o) => o.rawPaymentStatus === 'DA_THANH_TOAN').length,
    [webPendingConfirm]
  );

  const totalPendingValue = useMemo(
    () => webPendingConfirm.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [webPendingConfirm]
  );

  const checkOrderStock = (order) => {
    const items = order.items || [];
    if (items.length === 0) return { ok: true, label: 'Chưa có dòng SKU' };
    let missingCount = 0;
    let unknownCount = 0;
    items.forEach((item) => {
      const liveVariant = getVariantBySku(item.sku)?.variant;
      if (!liveVariant) {
        unknownCount += 1;
      } else if (Number(liveVariant.stock || 0) < Number(item.quantity || 0)) {
        missingCount += 1;
      }
    });
    if (missingCount > 0) {
      return { ok: false, label: `Thiếu tồn (${missingCount} SKU)` };
    }
    if (unknownCount === items.length) {
      return { ok: true, label: 'Chưa đối chiếu' };
    }
    return { ok: true, label: 'Đủ tồn kho' };
  };

  const handleStatusUpdate = async (order, nextStatusEnum, actionLabel, reason = '') => {
    setError('');
    setNotice('');
    setBusyCode(order.code);
    try {
      const res = await apiAdminUpdateOrderStatus(order.code, nextStatusEnum, reason);
      setNotice(
        res?.message || `Đã ${actionLabel.toLowerCase()} cho đơn web ${order.code}.`
      );
      setCancelTarget(null);
      setCancelReason('');
      await refreshStoreData();
    } catch (err) {
      setError(
        formatMissingEndpointNotice(
          `PATCH /api/quan-tri/don-hang/${order.code}/trang-thai`,
          err
        )
      );
    } finally {
      setBusyCode('');
    }
  };

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Đơn web chờ xử lý"
    >
      <div className="admin-page-header">
        <h1 className="admin-page-title">Danh sách đơn web chờ xử lý</h1>

        <div className="admin-header-actions">
          <Link to="/quan-tri/don-hang/nhap-tep" className="btn btn-secondary">
            <FileUp size={16} />
            <span>Nhập đơn từ tệp</span>
          </Link>
          <Link to="/quan-tri/don-hang/nhap-thu-cong" className="btn btn-primary">
            <Plus size={16} />
            <span>Thêm đơn thủ công</span>
          </Link>
        </div>
      </div>

      {/* Thanh điều hướng đồng bộ với AdminOrdersPage */}
      <div className="filter-chips">
        <Link to="/quan-tri/don-hang" className="chip-btn">
          Tất cả đơn đa kênh ({orders.length})
        </Link>
        <Link
          to="/quan-tri/don-hang/cho-xu-ly"
          className="chip-btn active"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Clock size={14} />
          <span>Đơn web chờ xử lý ({webPendingConfirm.length})</span>
        </Link>
        <Link
          to="/quan-tri/don-hang/ket-qua-nhap"
          className="chip-btn"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <FileSpreadsheet size={14} />
          <span>Kết quả nhập đơn</span>
        </Link>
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

      {/* 3 ô KPI cho đơn web */}
      <div className="kpi-grid-3">
        <div className="kpi-card">
          <span className="kpi-label">Đơn web chờ xác nhận</span>
          <span className="kpi-value">{webPendingConfirm.length} đơn</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Đã thanh toán trước</span>
          <span className="kpi-value">{paidPendingCount} đơn</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Tổng giá trị chờ xác nhận</span>
          <span className="kpi-value">{formatVND(totalPendingValue)}</span>
        </div>
      </div>

      {/* Chọn hàng đợi + tìm kiếm */}
      <div className="white-card" style={{ gap: '14px' }}>
        <div className="admin-page-header">
          <div className="filter-chips">
            <button
              type="button"
              className={`chip-btn ${queueTab === 'CHO_XAC_NHAN' ? 'active' : ''}`}
              onClick={() => setQueueTab('CHO_XAC_NHAN')}
            >
              Chờ xác nhận ({webPendingConfirm.length})
            </button>
            <button
              type="button"
              className={`chip-btn ${queueTab === 'DA_XAC_NHAN' ? 'active' : ''}`}
              onClick={() => setQueueTab('DA_XAC_NHAN')}
            >
              Đã xác nhận · Chờ giao ({webConfirmedWaitingShip.length})
            </button>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-input-wrap" style={{ maxWidth: '300px' }}>
              <Search size={16} className="search-input-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Tìm mã đơn, khách, SĐT, SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <select
              className="form-input"
              style={{ width: 'auto' }}
              aria-label="Lọc trạng thái thanh toán"
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              <option value="ALL">Tất cả thanh toán</option>
              <option value="DA_THANH_TOAN">Đã thanh toán</option>
              <option value="CHUA_THANH_TOAN">Chưa thanh toán</option>
              <option value="THAT_BAI">Thanh toán thất bại</option>
            </select>
          </div>
        </div>
      </div>

      {/* Hộp xác nhận hủy đơn */}
      {cancelTarget && (
        <div className="white-card zoom-pop" style={{ borderColor: 'var(--color-primary)' }}>
          <strong style={{ color: 'var(--color-primary)', fontSize: '16px' }}>
            Xác nhận hủy đơn website {cancelTarget.code} ({cancelTarget.customerName})
          </strong>
          <div className="form-field">
            <label className="form-label" htmlFor="pending-cancel-reason">
              Lý do hủy đơn (tùy chọn)
            </label>
            <input
              id="pending-cancel-reason"
              className="form-input"
              placeholder="VD: Hết hàng, khách yêu cầu hủy..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busyCode === cancelTarget.code}
              onClick={() => {
                setCancelTarget(null);
                setCancelReason('');
              }}
            >
              Đóng
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busyCode === cancelTarget.code}
              onClick={() =>
                handleStatusUpdate(cancelTarget, 'DA_HUY', 'Hủy đơn', cancelReason)
              }
            >
              <XCircle size={15} />
              <span>
                {busyCode === cancelTarget.code ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Bảng đơn web chờ xử lý */}
      <div className="table-card">
        {loading ? (
          <p style={{ margin: '12px 0', color: 'var(--color-muted)' }}>
            Đang tải danh sách đơn web...
          </p>
        ) : filteredQueue.length === 0 ? (
          <div className="empty-state-box" style={{ border: 'none', padding: '36px 16px' }}>
            <CheckCircle2 size={36} color="#1b5e20" />
            <h3 style={{ margin: 0, fontSize: '18px' }}>
              {queueTab === 'CHO_XAC_NHAN'
                ? 'Không có đơn website nào đang chờ xác nhận'
                : 'Không có đơn website nào đang chờ giao hàng'}
            </h3>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)' }}>
              Tất cả đơn trong hàng đợi này đã được xử lý hoặc không khớp điều kiện lọc.
            </p>
            <Link to="/quan-tri/don-hang" className="btn btn-secondary btn-sm">
              Xem tất cả đơn đa kênh
            </Link>
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Mã đơn</th>
                <th>Thời điểm</th>
                <th>Khách hàng</th>
                <th>Sản phẩm (SKU)</th>
                <th>Tồn kho</th>
                <th>Thanh toán</th>
                <th>Tổng tiền</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredQueue.map((order) => {
                const stockInfo = checkOrderStock(order);
                const isBusy = busyCode === order.code;
                return (
                  <tr key={order.code}>
                    <td>
                      <strong>{order.code}</strong>
                      <div style={{ marginTop: '4px' }}>
                        <span
                          className="status-pill"
                          style={{
                            ...getOrderStatusStyle(order.status),
                            padding: '3px 10px',
                            fontSize: '12px',
                          }}
                        >
                          {order.status}
                        </span>
                      </div>
                    </td>
                    <td>{order.shortTime}</td>
                    <td>
                      <strong>{order.customerName}</strong>
                      {order.phone && (
                        <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {order.phone}
                        </div>
                      )}
                      <div style={{ fontSize: '12px', color: 'var(--color-muted)', maxWidth: '220px' }}>
                        {order.address}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {(order.items || []).map((it) => (
                          <div key={it.sku} style={{ fontSize: '13px' }}>
                            <strong>{it.sku}</strong> × {it.quantity}
                            <span style={{ color: 'var(--color-muted)' }}>
                              {' '}
                              ({it.color}/{it.size})
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={
                          stockInfo.ok
                            ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                            : {
                                backgroundColor: 'var(--color-selected)',
                                color: 'var(--color-primary)',
                              }
                        }
                      >
                        {stockInfo.label}
                      </span>
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={getPaymentStatusStyle(order.paymentStatus)}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td>
                      <strong>{formatVND(order.total)}</strong>
                    </td>
                    <td>
                      <div className="table-actions-cell" style={{ flexWrap: 'wrap' }}>
                        <Link
                          to={`/quan-tri/don-hang/${encodeURIComponent(order.code)}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Eye size={14} />
                          <span>Xem</span>
                        </Link>

                        {queueTab === 'CHO_XAC_NHAN' ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy || !stockInfo.ok}
                            title={
                              !stockInfo.ok
                                ? 'Không đủ tồn kho để xác nhận đơn này'
                                : undefined
                            }
                            onClick={() =>
                              handleStatusUpdate(order, 'DA_XAC_NHAN', 'Xác nhận đơn')
                            }
                          >
                            <Check size={14} />
                            <span>{isBusy ? '...' : 'Xác nhận'}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusUpdate(order, 'DANG_GIAO', 'Chuyển giao hàng')
                            }
                          >
                            <Truck size={14} />
                            <span>{isBusy ? '...' : 'Giao hàng'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm"
                          disabled={isBusy}
                          onClick={() => {
                            setCancelTarget(order);
                            setCancelReason('');
                            setError('');
                          }}
                        >
                          <XCircle size={14} />
                          <span>Hủy</span>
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
