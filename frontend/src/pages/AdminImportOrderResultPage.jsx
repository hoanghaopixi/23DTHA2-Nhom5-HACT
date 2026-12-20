import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  FileUp,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import { loadImportResult } from '../utils/orderHelpers';

// HN5-1180: Tạo trang kết quả nhập đơn hàng (Multichannel Orders)
export default function AdminImportOrderResultPage() {
  const location = useLocation();
  const result = location.state || loadImportResult();

  const [filterStatus, setFilterStatus] = useState('ALL'); // 'ALL' | 'SUCCESS' | 'FAILED'
  const [searchTerm, setSearchTerm] = useState('');

  const rows = result?.rows || [];

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return rows.filter((row) => {
      if (filterStatus === 'SUCCESS' && row.status !== 'SUCCESS') return false;
      if (filterStatus === 'FAILED' && row.status === 'SUCCESS') return false;
      if (!q) return true;
      return (
        String(row.orderCode || '').toLowerCase().includes(q) ||
        String(row.externalCode || '').toLowerCase().includes(q) ||
        String(row.customerName || '').toLowerCase().includes(q) ||
        String(row.skuSummary || '').toLowerCase().includes(q) ||
        String(row.message || '').toLowerCase().includes(q)
      );
    });
  }, [rows, filterStatus, searchTerm]);

  const handleExportFailedCsv = () => {
    const failed = rows.filter((r) => r.status !== 'SUCCESS');
    if (failed.length === 0) return;
    const header = 'dong,madonngoai,nguonban,khachhang,sku_soluong,ly_do_loi';
    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const body = failed
      .map((r) =>
        [
          r.rowNumber,
          r.externalCode,
          r.channel,
          r.customerName,
          r.skuSummary,
          r.message,
        ]
          .map(escapeCell)
          .join(',')
      )
      .join('\n');

    const blob = new Blob([`\uFEFF${header}\n${body}\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bao_cao_dong_loi_nhap_don_HACT.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Kết quả nhập đơn hàng"
    >
      <Link to="/quan-tri/don-hang" className="back-nav-link">
        <ArrowLeft size={16} />
        <span>Quay lại bảng đơn hàng đa kênh</span>
      </Link>

      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Kết quả nhập đơn hàng</h1>
          {result && (
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--color-muted)' }}>
              {result.source} · {result.fileName} · Thực hiện lúc {result.createdAt}
            </p>
          )}
        </div>

        <div className="admin-header-actions">
          <Link to="/quan-tri/don-hang/nhap-tep" className="btn btn-secondary">
            <FileUp size={16} />
            <span>Nhập tệp khác</span>
          </Link>
          <Link to="/quan-tri/don-hang/nhap-thu-cong" className="btn btn-secondary">
            <Plus size={16} />
            <span>Nhập đơn thủ công</span>
          </Link>
          <Link to="/quan-tri/don-hang" className="btn btn-primary">
            <ClipboardList size={16} />
            <span>Danh sách đơn hàng</span>
          </Link>
        </div>
      </div>

      {!result ? (
        <div className="empty-state-box">
          <FileSpreadsheet size={38} color="var(--color-muted)" />
          <h2 style={{ margin: 0, fontSize: '20px' }}>Chưa có phiên nhập đơn hàng nào</h2>
          <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px', maxWidth: '480px' }}>
            Sau khi nhân viên nhập đơn từ tệp CSV hoặc tạo đơn thủ công thành công, kết quả chi tiết từng dòng (thành công / lỗi) sẽ hiển thị tại đây.
          </p>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '6px' }}>
            <Link to="/quan-tri/don-hang/nhap-tep" className="btn btn-primary">
              <FileUp size={16} />
              <span>Nhập đơn từ tệp CSV</span>
            </Link>
            <Link to="/quan-tri/don-hang/nhap-thu-cong" className="btn btn-secondary">
              <Plus size={16} />
              <span>Nhập đơn thủ công</span>
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* 4 KPI tổng hợp kết quả nhập */}
          <div className="kpi-grid-4">
            <div className="kpi-card">
              <span className="kpi-label">Tổng dòng xử lý</span>
              <span className="kpi-value">{result.totalRows}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Nhập thành công</span>
              <span className="kpi-value" style={{ color: '#1b5e20' }}>
                {result.successCount} đơn
              </span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Dòng lỗi / Bỏ qua</span>
              <span className="kpi-value">{result.failedCount} dòng</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Tổng giá trị đã nhập</span>
              <span className="kpi-value">{formatVND(result.totalAmount)}</span>
            </div>
          </div>

          {result.failedCount === 0 ? (
            <div className="notice-success-bar">
              ✓ Toàn bộ {result.successCount} dòng đơn hàng đã được nhập thành công vào hệ thống.
            </div>
          ) : (
            <div className="toast-banner">
              <span>
                Đã nhập thành công {result.successCount}/{result.totalRows} dòng. Có{' '}
                {result.failedCount} dòng bị lỗi cần kiểm tra lại.
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportFailedCsv}
              >
                <Download size={14} />
                <span>Tải báo cáo dòng lỗi (.csv)</span>
              </button>
            </div>
          )}

          {/* Bộ lọc kết quả nhập */}
          <div className="white-card" style={{ gap: '12px' }}>
            <div className="admin-page-header">
              <div className="filter-chips">
                <button
                  type="button"
                  className={`chip-btn ${filterStatus === 'ALL' ? 'active' : ''}`}
                  onClick={() => setFilterStatus('ALL')}
                >
                  Tất cả ({rows.length})
                </button>
                <button
                  type="button"
                  className={`chip-btn ${filterStatus === 'SUCCESS' ? 'active' : ''}`}
                  onClick={() => setFilterStatus('SUCCESS')}
                >
                  Thành công ({result.successCount})
                </button>
                <button
                  type="button"
                  className={`chip-btn ${filterStatus === 'FAILED' ? 'active' : ''}`}
                  onClick={() => setFilterStatus('FAILED')}
                >
                  Thất bại ({result.failedCount})
                </button>
              </div>

              <div className="search-input-wrap" style={{ maxWidth: '320px' }}>
                <Search size={16} className="search-input-icon" />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Tìm mã đơn, khách hàng, SKU, lỗi..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Bảng chi tiết từng dòng kết quả */}
          <div className="table-card">
            {filteredRows.length === 0 ? (
              <p style={{ margin: '12px 0', color: 'var(--color-muted)' }}>
                Không có dòng kết quả nào khớp điều kiện lọc.
              </p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Dòng</th>
                    <th>Mã đơn HACT</th>
                    <th>Mã đơn ngoài</th>
                    <th>Nguồn bán</th>
                    <th>Khách hàng</th>
                    <th>SKU × SL</th>
                    <th>Tổng tiền</th>
                    <th>Kết quả</th>
                    <th>Ghi chú / Lý do</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, idx) => {
                    const isSuccess = row.status === 'SUCCESS';
                    return (
                      <tr key={`${row.rowNumber}-${idx}`}>
                        <td>#{row.rowNumber}</td>
                        <td>
                          <strong>{row.orderCode || '—'}</strong>
                        </td>
                        <td>{row.externalCode || '—'}</td>
                        <td>{row.channel || '—'}</td>
                        <td>{row.customerName || '—'}</td>
                        <td>{row.skuSummary || '—'}</td>
                        <td>{formatVND(row.total)}</td>
                        <td>
                          <span
                            className="status-pill"
                            style={
                              isSuccess
                                ? {
                                    backgroundColor: '#eef6ef',
                                    color: '#1b5e20',
                                    gap: '5px',
                                  }
                                : {
                                    backgroundColor: 'var(--color-selected)',
                                    color: 'var(--color-primary)',
                                    gap: '5px',
                                  }
                            }
                          >
                            {isSuccess ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              <XCircle size={14} />
                            )}
                            <span>{isSuccess ? 'Thành công' : 'Thất bại'}</span>
                          </span>
                        </td>
                        <td
                          style={{
                            fontSize: '13px',
                            color: isSuccess ? 'var(--color-muted)' : 'var(--color-primary)',
                          }}
                        >
                          {row.message}
                        </td>
                        <td>
                          <div className="table-actions-cell">
                            {isSuccess && row.orderCode ? (
                              <Link
                                to={`/quan-tri/don-hang/${encodeURIComponent(row.orderCode)}`}
                                className="btn btn-secondary btn-sm"
                              >
                                <Eye size={14} />
                                <span>Xem đơn</span>
                              </Link>
                            ) : (
                              <span style={{ color: 'var(--color-muted)', fontSize: '12px' }}>
                                —
                              </span>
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
        </>
      )}
    </AdminLayout>
  );
}
