import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  ChevronRight,
  CreditCard,
  Heart,
  Search,
  User,
} from 'lucide-react';
import { formatVND } from '../utils/format';
import {
  ORDER_STATUS_OPTIONS,
  getOrderStatusStyle,
  getPaymentStatusStyle,
} from '../utils/orderHelpers';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

// HN5-1082 & HN5-1194: Trang lịch sử mua hàng, xem lịch sử và trạng thái đơn hàng (Figma MH-04)
export default function OrdersPage() {
  const { user } = useAuth();
  const { orders, loading, getVariantBySku } = useStore();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'highest' | 'lowest'

  // Lọc đơn hàng của khách đang đăng nhập (hoặc đơn Website nếu tài khoản vận hành kiểm tra)
  const myOrders = useMemo(() => {
    const base =
      user?.vaitro === 'KHACH_HANG'
        ? orders.filter(
            (o) =>
              (o.userId != null && user.manguoidung != null && o.userId === user.manguoidung) ||
              (o.userId == null &&
                o.customerName?.toLowerCase() === user.hoten?.toLowerCase())
          )
        : orders.filter((o) => o.channel === 'Website');

    return [...base].sort((a, b) =>
      String(b.ngaydatRaw || b.code).localeCompare(String(a.ngaydatRaw || a.code))
    );
  }, [orders, user]);

  // Thống kê tổng quan lịch sử mua hàng (HN5-1194)
  const historyStats = useMemo(() => {
    const inProgress = myOrders.filter((o) =>
      ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DANG_GIAO'].includes(o.rawStatus)
    ).length;
    const totalSpent = myOrders
      .filter((o) => o.rawStatus !== 'DA_HUY')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    return {
      totalCount: myOrders.length,
      inProgress,
      totalSpent,
    };
  }, [myOrders]);

  const statusCounts = useMemo(() => {
    const map = { ALL: myOrders.length };
    ORDER_STATUS_OPTIONS.forEach((opt) => {
      map[opt.label] = myOrders.filter((o) => o.status === opt.label).length;
    });
    return map;
  }, [myOrders]);

  const filteredOrders = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = myOrders.filter((order) => {
      if (statusFilter !== 'ALL' && order.status !== statusFilter) return false;
      if (!q) return true;
      const inItems = (order.items || []).some(
        (it) =>
          it.name?.toLowerCase().includes(q) || it.sku?.toLowerCase().includes(q)
      );
      return (
        order.code?.toLowerCase().includes(q) ||
        order.status?.toLowerCase().includes(q) ||
        inItems
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') {
        return String(a.ngaydatRaw || a.code).localeCompare(String(b.ngaydatRaw || b.code));
      }
      if (sortBy === 'highest') {
        return Number(b.total || 0) - Number(a.total || 0);
      }
      if (sortBy === 'lowest') {
        return Number(a.total || 0) - Number(b.total || 0);
      }
      return String(b.ngaydatRaw || b.code).localeCompare(String(a.ngaydatRaw || a.code));
    });
  }, [myOrders, statusFilter, searchTerm, sortBy]);

  const resolveItemImage = (item) => {
    const live = getVariantBySku(item.sku);
    return live?.variant?.image || live?.product?.image || item.image;
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="store-header">
        <div className="container store-header-inner">
          <Link to="/" className="brand-logo brand-logo--crimson zoom-press">
            HACT.
          </Link>

          <div className="header-actions">
            <Link to="/ho-so" className="btn btn-secondary btn-sm">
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

      <main className="orders-page-bg page-zoom-enter" style={{ flex: 1 }}>
        <div className="orders-center-wrap">
          <Link to="/" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Quay lại cửa hàng</span>
          </Link>

          <p className="eyebrow-crimson">TÀI KHOẢN / LỊCH SỬ MUA HÀNG</p>
          <h1 className="page-title-lg" style={{ marginBottom: '4px' }}>
            Lịch sử mua hàng
          </h1>

          {myOrders.length > 0 && (
            <div className="kpi-grid-3">
              <div className="kpi-card">
                <span className="kpi-label">Tổng số đơn đã đặt</span>
                <span className="kpi-value">{historyStats.totalCount} đơn</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Đang xử lý / giao hàng</span>
                <span className="kpi-value">{historyStats.inProgress} đơn</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Tổng chi tiêu hợp lệ</span>
                <span className="kpi-value">{formatVND(historyStats.totalSpent)}</span>
              </div>
            </div>
          )}

          <div className="white-card">
            <div className="account-tabs">
              <Link to="/ho-so" className="account-tab">
                <User size={18} />
                <span>Hồ sơ</span>
              </Link>
              <div className="account-tab active">
                <Box size={18} />
                <span>Đơn mua ({myOrders.length})</span>
              </div>
              <Link to="/yeu-thich" className="account-tab">
                <Heart size={18} />
                <span>Yêu thích</span>
              </Link>
            </div>

            {myOrders.length > 0 && (
              <>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <div className="search-input-wrap" style={{ flex: 1, maxWidth: '100%' }}>
                    <Search size={17} className="search-input-icon" />
                    <input
                      type="text"
                      className="search-input"
                      placeholder="Tìm theo mã đơn (VD: HACT-1024), tên sản phẩm hoặc mã SKU..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <select
                    className="form-input"
                    style={{ width: 'auto', minWidth: '170px' }}
                    aria-label="Sắp xếp lịch sử mua hàng"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="newest">Mới nhất trước</option>
                    <option value="oldest">Cũ nhất trước</option>
                    <option value="highest">Giá trị cao nhất</option>
                    <option value="lowest">Giá trị thấp nhất</option>
                  </select>
                </div>

                <div className="filter-chips">
                  <button
                    type="button"
                    className={`chip-btn ${statusFilter === 'ALL' ? 'active' : ''}`}
                    onClick={() => setStatusFilter('ALL')}
                  >
                    Tất cả ({statusCounts.ALL})
                  </button>
                  {ORDER_STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`chip-btn ${statusFilter === opt.label ? 'active' : ''}`}
                      onClick={() => setStatusFilter(opt.label)}
                    >
                      {opt.label} ({statusCounts[opt.label] || 0})
                    </button>
                  ))}
                </div>
              </>
            )}

            {loading ? (
              <p style={{ margin: '12px 0', color: 'var(--color-muted)' }}>
                Đang tải lịch sử đơn hàng từ hệ thống...
              </p>
            ) : myOrders.length === 0 ? (
              <div style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <strong style={{ fontSize: '18px' }}>Chưa có đơn hàng nào</strong>
                <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                  Tài khoản của bạn chưa phát sinh đơn hàng trên hệ thống HACT.
                </p>
                <Link to="/danh-muc" className="btn btn-primary btn-full">
                  Khám phá sản phẩm ngay
                </Link>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div style={{ padding: '16px 0', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <strong style={{ fontSize: '16px' }}>Không có đơn hàng phù hợp bộ lọc</strong>
                <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                  Thử xóa từ khóa hoặc chuyển sang tab Tất cả để xem toàn bộ đơn mua.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: 'fit-content' }}
                  onClick={() => {
                    setStatusFilter('ALL');
                    setSearchTerm('');
                  }}
                >
                  Xem tất cả đơn mua
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
                {filteredOrders.map((order) => {
                  const firstItem = order.items?.[0];
                  const extraCount = Math.max(0, (order.items?.length || 0) - 1);
                  return (
                    <article key={order.code} className="surface-card order-history-card">
                      <div className="order-history-head">
                        <div>
                          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                            {order.code}
                          </h2>
                          <p style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--color-muted)' }}>
                            {order.date} · {order.time} · {order.channel}
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <span className="status-pill" style={getOrderStatusStyle(order.status)}>
                            {order.status}
                          </span>
                          <span className="status-pill" style={getPaymentStatusStyle(order.paymentStatus)}>
                            {order.paymentStatus}
                          </span>
                        </div>
                      </div>

                      {firstItem && (
                        <div className="order-history-item">
                          <img
                            src={resolveItemImage(firstItem)}
                            alt={firstItem.name}
                            className="cart-item-thumb"
                            style={{ width: '54px', height: '68px' }}
                          />
                          <div style={{ flex: 1 }}>
                            <strong style={{ fontSize: '14px' }}>{firstItem.name}</strong>
                            <p className="cart-item-meta" style={{ fontSize: '13px' }}>
                              {firstItem.sku} · {firstItem.color} / {firstItem.size} · SL: {firstItem.quantity}
                            </p>
                            {extraCount > 0 && (
                              <p className="cart-item-meta" style={{ fontSize: '12px' }}>
                                + {extraCount} sản phẩm khác trong đơn
                              </p>
                            )}
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '12px', color: 'var(--color-muted)', display: 'block' }}>
                              Tổng thanh toán
                            </span>
                            <strong className="summary-total-price" style={{ fontSize: '16px' }}>
                              {formatVND(order.total)}
                            </strong>
                          </div>
                        </div>
                      )}

                      {order.address && (
                        <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
                          Giao đến: {order.address}
                        </p>
                      )}

                      <div className="order-history-actions">
                        <Link
                          to={`/ket-qua-thanh-toan?maDon=${encodeURIComponent(order.code)}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <CreditCard size={15} />
                          <span>Kết quả thanh toán</span>
                        </Link>
                        <Link
                          to={`/don-mua/${encodeURIComponent(order.code)}`}
                          className="btn btn-primary btn-sm"
                        >
                          <span>Xem chi tiết &amp; theo dõi</span>
                          <ChevronRight size={15} />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
