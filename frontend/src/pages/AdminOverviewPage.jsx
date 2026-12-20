import React, { useMemo, useState } from 'react';
import { Calendar } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import { ORDER_CHANNELS } from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// HN5-1154 & HN5-1078: Tổng quan bán hàng đa kênh tính động từ dữ liệu đơn hàng thực tế trên MySQL
export default function AdminOverviewPage() {
  const { orders, apiStatus } = useStore();
  const [channelFilter, setChannelFilter] = useState('ALL');

  const todayLabel = useMemo(() => new Date().toLocaleDateString('vi-VN'), []);

  const validOrders = useMemo(
    () => orders.filter((o) => o.rawStatus !== 'DA_HUY'),
    [orders]
  );

  const cancelledOrders = useMemo(
    () => orders.filter((o) => o.rawStatus === 'DA_HUY'),
    [orders]
  );

  const filteredValidOrders = useMemo(() => {
    if (channelFilter === 'ALL') return validOrders;
    return validOrders.filter((o) => o.rawChannel === channelFilter);
  }, [validOrders, channelFilter]);

  const totalRevenue = useMemo(
    () => filteredValidOrders.reduce((sum, o) => sum + Number(o.total || 0), 0),
    [filteredValidOrders]
  );

  const totalUnitsSold = useMemo(
    () =>
      filteredValidOrders.reduce(
        (sum, o) =>
          sum +
          (o.items || []).reduce((lineSum, it) => lineSum + Number(it.quantity || 0), 0),
        0
      ),
    [filteredValidOrders]
  );

  const channelBreakdown = useMemo(() => {
    const allValidTotal = validOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    return ORDER_CHANNELS.map((ch) => {
      const revenue = validOrders
        .filter((o) => o.rawChannel === ch.value)
        .reduce((sum, o) => sum + Number(o.total || 0), 0);
      const percent = allValidTotal > 0 ? Math.round((revenue / allValidTotal) * 100) : 0;
      return { ...ch, revenue, percent };
    });
  }, [validOrders]);

  const topSellingProducts = useMemo(() => {
    const qtyByProduct = new Map();
    filteredValidOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const key = item.name || item.sku || 'Sản phẩm';
        qtyByProduct.set(key, (qtyByProduct.get(key) || 0) + Number(item.quantity || 0));
      });
    });
    return Array.from(qtyByProduct.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [filteredValidOrders]);

  return (
    <AdminLayout
      activeMenu="dashboard"
      breadcrumb="HACT.  /  Vận hành cửa hàng"
    >
      <div className="admin-page-header">
        <h1 className="admin-page-title">Tổng quan bán hàng</h1>
        {apiStatus && (
          <span className="status-pill" style={{ fontSize: '12px' }}>
            {apiStatus}
          </span>
        )}
      </div>

      <div className="filter-chips">
        <span
          className="chip-btn active"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Calendar size={16} />
          <span>{todayLabel}</span>
        </span>
        <button
          type="button"
          className={`chip-btn ${channelFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => setChannelFilter('ALL')}
        >
          Tất cả kênh
        </button>
        {ORDER_CHANNELS.map((ch) => (
          <button
            key={ch.value}
            type="button"
            className={`chip-btn ${channelFilter === ch.value ? 'active' : ''}`}
            onClick={() => setChannelFilter(ch.value)}
          >
            {ch.label}
          </button>
        ))}
      </div>

      <div className="kpi-grid-3">
        <div className="kpi-card">
          <span className="kpi-label">Đơn hợp lệ</span>
          <span className="kpi-value">{filteredValidOrders.length}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Doanh thu sau giảm</span>
          <span className="kpi-value">{formatVND(totalRevenue)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Sản phẩm đã bán</span>
          <span className="kpi-value">{totalUnitsSold}</span>
        </div>
      </div>

      {cancelledOrders.length > 0 && (
        <div className="notice-success-bar">
          ✓ {cancelledOrders.map((o) => o.code).join(', ')} đã hủy; không tính vào doanh thu hoặc mẫu bán chạy.
        </div>
      )}

      <section className="white-card">
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
          Doanh thu theo nguồn bán
        </h2>

        {channelBreakdown.map((ch) => (
          <div className="channel-bar-row" key={ch.value}>
            <div className="kv-row">
              <span className="kv-key">{ch.label}</span>
              <span className="kv-val">{formatVND(ch.revenue)}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${ch.percent}%` }} />
            </div>
          </div>
        ))}
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Mẫu bán chạy</h2>
        <div className="table-card" style={{ padding: '12px 20px' }}>
          {topSellingProducts.length === 0 ? (
            <p style={{ margin: '8px 0', color: 'var(--color-muted)', fontSize: '14px' }}>
              Chưa có sản phẩm bán ra trên kênh đã chọn.
            </p>
          ) : (
            <table className="data-table" style={{ minWidth: '480px' }}>
              <thead>
                <tr>
                  <th>Thứ hạng</th>
                  <th>Mẫu</th>
                  <th style={{ textAlign: 'right' }}>Số lượng</th>
                </tr>
              </thead>
              <tbody>
                {topSellingProducts.map((item, idx) => (
                  <tr key={item.name}>
                    <td>
                      <strong>{String(idx + 1).padStart(2, '0')}</strong>
                    </td>
                    <td>{item.name}</td>
                    <td style={{ textAlign: 'right' }}>{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
