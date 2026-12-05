import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1154: Thiết kế layout quản trị (Figma VH-09 / Tổng quan bán hàng 6:6400)
export default function AdminOverviewPage() {
  const { apiStatus } = useStore();
  const [channelFilter, setChannelFilter] = useState('all');

  const websiteRevenue = 0;
  const storeRevenue = 419000;
  const facebookRevenue = 0;
  const totalRevenue = channelFilter === 'website' ? websiteRevenue : storeRevenue;

  return (
    <AdminLayout
      activeMenu="dashboard"
      breadcrumb="HACT.  /  Vận hành cửa hàng"
      roleLabel="Quản trị viên"
      userLabel="Hà · Quản trị viên"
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
        <span className="chip-btn active" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <Calendar size={16} />
          <span>18/12/2026</span>
        </span>
        <button
          type="button"
          className={`chip-btn ${channelFilter === 'all' ? 'active' : ''}`}
          onClick={() => setChannelFilter('all')}
        >
          Tất cả kênh
        </button>
        <button
          type="button"
          className={`chip-btn ${channelFilter === 'website' ? 'active' : ''}`}
          onClick={() => setChannelFilter('website')}
        >
          Website
        </button>
      </div>

      <div className="kpi-grid-3">
        <div className="kpi-card">
          <span className="kpi-label">Đơn hợp lệ</span>
          <span className="kpi-value">{channelFilter === 'website' ? 0 : 1}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Doanh thu sau giảm</span>
          <span className="kpi-value">{formatVND(totalRevenue)}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Sản phẩm đã bán</span>
          <span className="kpi-value">{channelFilter === 'website' ? 0 : 1}</span>
        </div>
      </div>

      <div className="notice-success-bar">
        ✓ HACT-1024 đã hủy; không tính vào doanh thu hoặc bán chạy.
      </div>

      <section className="white-card">
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
          Doanh thu theo nguồn bán
        </h2>

        <div className="channel-bar-row">
          <div className="kv-row">
            <span className="kv-key">Website</span>
            <span className="kv-val">{formatVND(websiteRevenue)}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: '0%' }} />
          </div>
        </div>

        <div className="channel-bar-row">
          <div className="kv-row">
            <span className="kv-key">Tại cửa hàng</span>
            <span className="kv-val">{formatVND(storeRevenue)}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: '35%' }} />
          </div>
        </div>

        <div className="channel-bar-row">
          <div className="kv-row">
            <span className="kv-key">Facebook</span>
            <span className="kv-val">{formatVND(facebookRevenue)}</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: '0%' }} />
          </div>
        </div>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Mẫu bán chạy</h2>
        <div className="table-card" style={{ padding: '12px 20px' }}>
          <table className="data-table" style={{ minWidth: '480px' }}>
            <thead>
              <tr>
                <th>Thứ hạng</th>
                <th>Mẫu</th>
                <th style={{ textAlign: 'right' }}>Số lượng</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>01</strong>
                </td>
                <td>Áo sơ mi poplin</td>
                <td style={{ textAlign: 'right' }}>1</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
