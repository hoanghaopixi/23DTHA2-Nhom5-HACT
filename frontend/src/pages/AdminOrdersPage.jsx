import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Clock,
  Eye,
  FileSpreadsheet,
  FileUp,
  Plus,
  RotateCcw,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import {
  apiAdminUpdateOrderStatus,
  apiSearchAdminOrders,
  mapApiOrderToUi,
} from '../services/api';
import {
  ORDER_CHANNELS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  formatMissingEndpointNotice,
  getOrderStatusStyle,
  getPaymentStatusStyle,
  isMissingEndpointError,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// HN5-1182, HN5-1077, HN5-1186: Bảng đơn hàng cho nhân viên, tìm kiếm đơn hàng đa kênh, nút giao hàng và hủy đơn
export default function AdminOrdersPage() {
  const { orders, loading, refreshStoreData } = useStore();

  // Bộ lọc tìm kiếm đa kênh (HN5-1077)
  const [searchTerm, setSearchTerm] = useState('');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Kết quả từ API tìm kiếm Backend (nếu Backend hỗ trợ GET /api/quan-tri/don-hang?...)
  const [serverFilteredOrders, setServerFilteredOrders] = useState(null);
  const [searchingApi, setSearchingApi] = useState(false);

  // Thao tác giao hàng / hủy đơn (HN5-1186)
  const [busyOrderCode, setBusyOrderCode] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const sourceOrders = serverFilteredOrders !== null ? serverFilteredOrders : orders;

  const pendingWebCount = useMemo(
    () => orders.filter((o) => o.rawChannel === 'WEBSITE' && o.rawStatus === 'CHO_XAC_NHAN').length,
    [orders]
  );

  // KPI tính động từ dữ liệu thật
  const kpis = useMemo(() => {
    const pendingAll = orders.filter((o) => o.rawStatus === 'CHO_XAC_NHAN').length;
    const shipping = orders.filter((o) => o.rawStatus === 'DANG_GIAO').length;
    const delivered = orders.filter((o) => o.rawStatus === 'GIAO_THANH_CONG').length;
    const validRevenue = orders
      .filter((o) => o.rawStatus !== 'DA_HUY')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    return { pendingAll, shipping, delivered, validRevenue };
  }, [orders]);

  // Lọc kết hợp theo từ khóa, nguồn bán, trạng thái đơn, thanh toán và ngày đặt
  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return sourceOrders
      .filter((order) => {
        if (channelFilter !== 'ALL' && order.rawChannel !== channelFilter) return false;
        if (statusFilter !== 'ALL' && order.rawStatus !== statusFilter) return false;
        if (paymentFilter !== 'ALL' && order.rawPaymentStatus !== paymentFilter) return false;
        if (dateFrom && order.isoDate && order.isoDate < dateFrom) return false;
        if (dateTo && order.isoDate && order.isoDate > dateTo) return false;

        if (!q) return true;
        const matchItem = (order.items || []).some(
          (it) =>
            it.sku?.toLowerCase().includes(q) || it.name?.toLowerCase().includes(q)
        );
        return (
          order.code?.toLowerCase().includes(q) ||
          order.externalCode?.toLowerCase().includes(q) ||
          order.customerName?.toLowerCase().includes(q) ||
          order.phone?.toLowerCase().includes(q) ||
          order.channel?.toLowerCase().includes(q) ||
          matchItem
        );
      })
      .sort((a, b) =>
        String(b.ngaydatRaw || b.code).localeCompare(String(a.ngaydatRaw || a.code))
      );
  }, [sourceOrders, searchTerm, channelFilter, statusFilter, paymentFilter, dateFrom, dateTo]);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    channelFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    paymentFilter !== 'ALL' ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const handleServerSearch = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSearchingApi(true);
    try {
      const res = await apiSearchAdminOrders({
        q: searchTerm,
        nguonBan: channelFilter === 'ALL' ? '' : channelFilter,
        trangThai: statusFilter === 'ALL' ? '' : statusFilter,
        thanhToan: paymentFilter === 'ALL' ? '' : paymentFilter,
        tuNgay: dateFrom,
        denNgay: dateTo,
      });
      const list = Array.isArray(res) ? res : res?.danhSach || res?.content || [];
      setServerFilteredOrders(list.map(mapApiOrderToUi));
    } catch (err) {
      // Nếu Backend chưa triển khai GET /api/quan-tri/don-hang, giữ lọc trực tiếp trên dữ liệu thật từ GET /api/don-hang
      if (isMissingEndpointError(err)) {
        setServerFilteredOrders(null);
      } else {
        setError(err.message);
      }
    } finally {
      setSearchingApi(false);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setChannelFilter('ALL');
    setStatusFilter('ALL');
    setPaymentFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setServerFilteredOrders(null);
  };

  // HN5-1186: Chuyển trạng thái đơn hàng (Xác nhận / Giao hàng / Giao thành công / Hủy đơn)
  const handleStatusChange = async (order, nextStatusEnum, actionLabel, reason = '') => {
    setError('');
    setNotice('');
    setBusyOrderCode(order.code);
    try {
      const res = await apiAdminUpdateOrderStatus(order.code, nextStatusEnum, reason);
      setNotice(
        res?.message || `Đã ${actionLabel.toLowerCase()} cho đơn hàng ${order.code}.`
      );
      setCancelTarget(null);
      setCancelReason('');
      setServerFilteredOrders(null);
      await refreshStoreData();
    } catch (err) {
      setError(
        formatMissingEndpointNotice(
          `PATCH /api/quan-tri/don-hang/${order.code}/trang-thai`,
          err
        )
      );
    } finally {
      setBusyOrderCode('');
    }
  };

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Quản lý đơn hàng đa kênh"
    >
      <div className="admin-page-header">
        <h1 className="admin-page-title">Quản lý đơn hàng đa kênh</h1>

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

      {/* Thanh điều hướng nhanh giữa các màn hình Đơn hàng đa kênh */}
      <div className="filter-chips">
        <Link to="/quan-tri/don-hang" className="chip-btn active">
          Tất cả đơn đa kênh ({orders.length})
        </Link>
        <Link
          to="/quan-tri/don-hang/cho-xu-ly"
          className="chip-btn"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <Clock size={14} />
          <span>Đơn web chờ xử lý ({pendingWebCount})</span>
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

      {notice && (
        <div className="notice-success-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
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

      {/* KPI tổng quan tính động từ đơn hàng thực */}
      <div className="kpi-grid-4">
        <div className="kpi-card">
          <span className="kpi-label">Chờ xác nhận</span>
          <span className="kpi-value">
            {kpis.pendingAll} đơn{pendingWebCount > 0 ? ` (${pendingWebCount} Web)` : ''}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Đang giao hàng</span>
          <span className="kpi-value">{kpis.shipping} đơn</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Giao thành công</span>
          <span className="kpi-value">{kpis.delivered} đơn</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Doanh thu đơn hợp lệ</span>
          <span className="kpi-value">{formatVND(kpis.validRevenue)}</span>
        </div>
      </div>

      {/* HN5-1077: Thanh tìm kiếm và lọc đơn hàng đa kênh */}
      <form className="white-card" onSubmit={handleServerSearch} style={{ gap: '14px' }}>
        <div className="orders-search-grid">
          <div className="search-input-wrap" style={{ maxWidth: '100%' }}>
            <Search size={17} className="search-input-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Tìm theo mã đơn, mã đơn ngoài, tên khách hàng, SĐT hoặc mã SKU..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (serverFilteredOrders !== null) setServerFilteredOrders(null);
              }}
            />
          </div>

          <select
            className="form-input"
            aria-label="Lọc theo trạng thái đơn"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              if (serverFilteredOrders !== null) setServerFilteredOrders(null);
            }}
          >
            <option value="ALL">Tất cả trạng thái đơn</option>
            {ORDER_STATUS_OPTIONS.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            className="form-input"
            aria-label="Lọc theo trạng thái thanh toán"
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              if (serverFilteredOrders !== null) setServerFilteredOrders(null);
            }}
          >
            <option value="ALL">Tất cả thanh toán</option>
            {PAYMENT_STATUS_OPTIONS.map((ps) => (
              <option key={ps.value} value={ps.value}>
                {ps.label}
              </option>
            ))}
          </select>

          <button type="submit" className="btn btn-primary" disabled={searchingApi}>
            <Search size={16} />
            <span>{searchingApi ? 'Đang tìm...' : 'Tìm kiếm'}</span>
          </button>
        </div>

        <div className="orders-filter-row">
          <div className="filter-chips">
            <button
              type="button"
              className={`chip-btn ${channelFilter === 'ALL' ? 'active' : ''}`}
              onClick={() => {
                setChannelFilter('ALL');
                if (serverFilteredOrders !== null) setServerFilteredOrders(null);
              }}
            >
              Tất cả kênh
            </button>
            {ORDER_CHANNELS.map((ch) => (
              <button
                key={ch.value}
                type="button"
                className={`chip-btn ${channelFilter === ch.value ? 'active' : ''}`}
                onClick={() => {
                  setChannelFilter(ch.value);
                  if (serverFilteredOrders !== null) setServerFilteredOrders(null);
                }}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="date"
              className="form-input"
              style={{ minHeight: '40px', width: 'auto', padding: '6px 10px' }}
              aria-label="Từ ngày"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <span style={{ color: 'var(--color-muted)', fontSize: '13px' }}>đến</span>
            <input
              type="date"
              className="form-input"
              style={{ minHeight: '40px', width: 'auto', padding: '6px 10px' }}
              aria-label="Đến ngày"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetFilters}
              >
                <RotateCcw size={14} />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>

        <div style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
          Hiển thị <strong>{filteredOrders.length}</strong> / {orders.length} đơn hàng
        </div>
      </form>

      {/* Hộp xác nhận hủy đơn (HN5-1186) */}
      {cancelTarget && (
        <div className="white-card zoom-pop" style={{ borderColor: 'var(--color-primary)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <strong style={{ color: 'var(--color-primary)', fontSize: '16px' }}>
              Xác nhận hủy đơn hàng {cancelTarget.code} ({cancelTarget.customerName})
            </strong>
            <span className="status-pill" style={getOrderStatusStyle(cancelTarget.status)}>
              Hiện tại: {cancelTarget.status}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
            Hủy đơn sẽ chuyển trạng thái sang <strong>Đã hủy</strong> và hoàn tồn kho theo quy tắc hệ thống nếu đơn đã trừ tồn.
          </p>
          <div className="form-field">
            <label className="form-label" htmlFor="cancel-order-reason">
              Lý do hủy đơn (tùy chọn)
            </label>
            <input
              id="cancel-order-reason"
              className="form-input"
              placeholder="VD: Khách đổi ý, không liên hệ được khách hàng..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={busyOrderCode === cancelTarget.code}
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
              disabled={busyOrderCode === cancelTarget.code}
              onClick={() =>
                handleStatusChange(cancelTarget, 'DA_HUY', 'Hủy đơn', cancelReason)
              }
            >
              <XCircle size={15} />
              <span>
                {busyOrderCode === cancelTarget.code ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* HN5-1182: Bảng đơn hàng cho nhân viên */}
      <div className="table-card">
        {loading ? (
          <p style={{ margin: '12px 0', color: 'var(--color-muted)' }}>
            Đang tải danh sách đơn hàng từ hệ thống...
          </p>
        ) : filteredOrders.length === 0 ? (
          <div className="empty-state-box" style={{ border: 'none', padding: '32px 16px' }}>
            <h3 style={{ margin: 0, fontSize: '18px' }}>Không tìm thấy đơn hàng phù hợp</h3>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)' }}>
              Thử thay đổi từ khóa tìm kiếm, kênh bán hoặc trạng thái đơn hàng.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleResetFilters}
              >
                Đặt lại bộ lọc
              </button>
            )}
          </div>
        ) : (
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
              {filteredOrders.map((order) => {
                const isBusy = busyOrderCode === order.code;
                const canConfirm = order.rawStatus === 'CHO_XAC_NHAN';
                const canShip = order.rawStatus === 'DA_XAC_NHAN';
                const canDeliver = order.rawStatus === 'DANG_GIAO';
                const canCancel = ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_GIAO'].includes(
                  order.rawStatus
                );

                return (
                  <tr key={order.code}>
                    <td>
                      <strong>{order.code}</strong>
                      {order.externalCode && (
                        <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          Ngoài: {order.externalCode}
                        </div>
                      )}
                    </td>
                    <td>{order.shortTime}</td>
                    <td>
                      <div>{order.customerName}</div>
                      {order.phone && (
                        <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                          {order.phone}
                        </div>
                      )}
                    </td>
                    <td>
                      <div>{order.channel}</div>
                      <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                        {order.sourceMethod}
                      </div>
                    </td>
                    <td>
                      <span className="status-pill" style={getOrderStatusStyle(order.status)}>
                        {order.status}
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

                        {canConfirm && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(order, 'DA_XAC_NHAN', 'Xác nhận đơn')
                            }
                          >
                            <Check size={14} />
                            <span>{isBusy ? '...' : 'Xác nhận'}</span>
                          </button>
                        )}

                        {canShip && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(order, 'DANG_GIAO', 'Chuyển giao hàng')
                            }
                          >
                            <Truck size={14} />
                            <span>{isBusy ? '...' : 'Giao hàng'}</span>
                          </button>
                        )}

                        {canDeliver && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(
                                order,
                                'GIAO_THANH_CONG',
                                'Hoàn tất giao hàng'
                              )
                            }
                          >
                            <Check size={14} />
                            <span>{isBusy ? '...' : 'Đã giao'}</span>
                          </button>
                        )}

                        {canCancel && (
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
                            <span>Hủy đơn</span>
                          </button>
                        )}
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
