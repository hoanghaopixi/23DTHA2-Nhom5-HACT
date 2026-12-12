import React, { useEffect, useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import { apiAdminAdjustStock, apiAdminGetInventory } from '../services/api';
import { formatVND } from '../utils/format';
import { useStore } from '../context/StoreContext';

export default function AdminInventoryPage() {
  const { refreshStoreData } = useStore();
  const [skus, setSkus] = useState([]);
  const [search, setSearch] = useState('');
  const [filterAlert, setFilterAlert] = useState('ALL');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadInventory = async () => {
    try {
      const res = await apiAdminGetInventory();
      setSkus(res.danhSachSku || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleAdjust = async (item, delta) => {
    setError('');
    setNotice('');
    try {
      const res = await apiAdminAdjustStock(
        item.mabienthe,
        delta,
        delta > 0 ? 'Nhập thêm hàng' : 'Điều chỉnh giảm tồn'
      );
      setNotice(res.message);
      await loadInventory();
      await refreshStoreData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered = skus.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      s.masku.toLowerCase().includes(q) ||
      s.tensanpham.toLowerCase().includes(q);
    const matchAlert = filterAlert === 'ALL' || s.canhBao === filterAlert;
    return matchText && matchAlert;
  });

  const outCount = skus.filter((s) => s.canhBao === 'HET_HANG').length;
  const lowCount = skus.filter((s) => s.canhBao === 'SAP_HET').length;

  return (
    <AdminLayout activeMenu="inventory" breadcrumb="HACT.  /  Vận hành cửa hàng  /  Tồn kho">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Quản lý tồn kho theo SKU</h1>
      </div>

      {notice && <div className="notice-success-bar zoom-pop">{notice}</div>}
      {error && <div className="toast-banner zoom-pop">{error}</div>}

      <div className="kpi-grid-3">
        <div className="kpi-card">
          <span className="kpi-label">Tổng số SKU</span>
          <span className="kpi-value">{skus.length}</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Sắp hết hàng</span>
          <span className="kpi-value">{lowCount} SKU</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Hết hàng</span>
          <span className="kpi-value">{outCount} SKU</span>
        </div>
      </div>

      <div className="admin-page-header">
        <input
          className="form-input"
          style={{ maxWidth: '340px' }}
          placeholder="Tìm theo mã SKU hoặc tên sản phẩm..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="filter-chips">
          {[
            ['ALL', 'Tất cả'],
            ['HET_HANG', 'Hết hàng'],
            ['SAP_HET', 'Sắp hết'],
            ['DU_HANG', 'Đủ hàng'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`chip-btn ${filterAlert === k ? 'active' : ''}`}
              onClick={() => setFilterAlert(k)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Mã SKU</th>
              <th>Sản phẩm</th>
              <th>Biến thể</th>
              <th>Giá bán</th>
              <th>Tồn kho</th>
              <th>Cảnh báo</th>
              <th>Điều chỉnh</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.mabienthe}>
                <td>
                  <strong>{item.masku}</strong>
                </td>
                <td>{item.tensanpham}</td>
                <td>
                  {item.mausac} / {item.kichco}
                </td>
                <td>{formatVND(item.giaban)}</td>
                <td>
                  <strong>{item.soluongton}</strong> (ngưỡng {item.nguongcanhbao})
                </td>
                <td>
                  <span
                    className="status-pill"
                    style={
                      item.canhBao === 'HET_HANG'
                        ? { backgroundColor: 'var(--color-selected)', color: 'var(--color-primary)' }
                        : item.canhBao === 'SAP_HET'
                        ? { backgroundColor: '#fff8e1', color: '#8d6e00' }
                        : { backgroundColor: '#eef6ef', color: '#1b5e20' }
                    }
                  >
                    {item.canhBao === 'HET_HANG'
                      ? 'Hết hàng'
                      : item.canhBao === 'SAP_HET'
                      ? 'Sắp hết'
                      : 'Đủ hàng'}
                  </span>
                </td>
                <td>
                  <div className="table-actions-cell">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleAdjust(item, -1)}
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleAdjust(item, 1)}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleAdjust(item, 5)}
                    >
                      +5
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
