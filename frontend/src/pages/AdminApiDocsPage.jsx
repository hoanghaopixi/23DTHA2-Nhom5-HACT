import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { apiGetApiCatalog } from '../services/api';

const METHOD_BADGE_STYLE = {
  GET: { backgroundColor: '#eef6ef', color: '#1b5e20' },
  POST: { backgroundColor: '#eef4ff', color: '#1d4ed8' },
  PUT: { backgroundColor: '#fff8e1', color: '#8d6e00' },
  PATCH: { backgroundColor: '#f3f0ff', color: '#5b21b6' },
  DELETE: { backgroundColor: 'var(--color-selected)', color: 'var(--color-primary)' },
};

// HN5-1071 & HN5-1163: Trang tra cứu tài liệu REST API động từ Spring Boot & OpenAPI
export default function AdminApiDocsPage() {
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [copiedKey, setCopiedKey] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiGetApiCatalog();
      setCatalog(res);
    } catch (err) {
      setError(err?.message || 'Không thể tải danh mục REST API từ máy chủ.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const endpoints = catalog?.danhSach || [];

  const groups = useMemo(
    () => [...new Set(endpoints.map((e) => e.nhom).filter(Boolean))],
    [endpoints]
  );

  const methodStats = useMemo(() => {
    const getCount = endpoints.filter((e) => e.method === 'GET').length;
    const writeCount = endpoints.length - getCount;
    return {
      total: catalog?.tongSoEndpoint ?? endpoints.length,
      getCount,
      writeCount,
      groupCount: groups.length,
    };
  }, [catalog?.tongSoEndpoint, endpoints, groups.length]);

  const filteredEndpoints = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return endpoints.filter((ep) => {
      if (methodFilter !== 'ALL' && ep.method !== methodFilter) return false;
      if (groupFilter !== 'ALL' && ep.nhom !== groupFilter) return false;
      if (!q) return true;
      return (
        ep.path?.toLowerCase().includes(q) ||
        ep.moTa?.toLowerCase().includes(q) ||
        ep.nhom?.toLowerCase().includes(q) ||
        ep.phanQuyen?.toLowerCase().includes(q)
      );
    });
  }, [endpoints, methodFilter, groupFilter, searchTerm]);

  const hasFilters =
    Boolean(searchTerm.trim()) || methodFilter !== 'ALL' || groupFilter !== 'ALL';

  const handleCopyPath = async (ep) => {
    const key = `${ep.method}-${ep.path}`;
    try {
      await navigator.clipboard.writeText(ep.path);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 1800);
    } catch {
      // ignore clipboard errors in headless environments
    }
  };

  return (
    <AdminLayout
      activeMenu="apidocs"
      breadcrumb="HACT.  /  Hệ thống  /  Tài liệu API"
    >
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Tra cứu tài liệu REST API</h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--color-muted)' }}>
            {catalog
              ? `${catalog.tieuDe} · Phiên bản ${catalog.phienBan} (đồng bộ trực tiếp từ Spring MVC)`
              : 'Danh mục endpoint REST API hệ thống bán hàng đa kênh HACT'}
          </p>
        </div>

        <div className="admin-header-actions">
          {catalog?.swaggerUiUrl && (
            <a
              href={catalog.swaggerUiUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary btn-sm"
            >
              <ExternalLink size={15} />
              <span>Swagger UI</span>
            </a>
          )}

          {catalog?.openApiJsonUrl && (
            <a
              href={catalog.openApiJsonUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary btn-sm"
            >
              <FileCode2 size={15} />
              <span>OpenAPI JSON</span>
            </a>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={loading}
            onClick={loadCatalog}
          >
            <RefreshCw size={15} className={loading ? 'chatbot-spin' : ''} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="toast-banner" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="kpi-grid-4">
        <div className="kpi-card">
          <span className="kpi-label">Tổng số Endpoint</span>
          <span className="kpi-value">{methodStats.total} API</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Nhóm nghiệp vụ</span>
          <span className="kpi-value">{methodStats.groupCount} nhóm</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Truy vấn (GET)</span>
          <span className="kpi-value">{methodStats.getCount} API</span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Ghi / Cập nhật (POST · PUT · PATCH · DELETE)</span>
          <span className="kpi-value">{methodStats.writeCount} API</span>
        </div>
      </div>

      <div className="white-card" style={{ gap: '14px' }}>
        <div className="filter-chips" role="tablist" aria-label="Lọc phương thức HTTP">
          {['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={methodFilter === m}
              className={`chip-btn ${methodFilter === m ? 'active' : ''}`}
              onClick={() => setMethodFilter(m)}
            >
              {m === 'ALL' ? 'Tất cả phương thức' : m}
            </button>
          ))}
        </div>

        <div className="conv-filter-bar">
          <div className="search-input-wrap" style={{ maxWidth: '100%' }}>
            <Search size={16} className="search-input-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Tìm đường dẫn /api/..., mô tả nghiệp vụ hoặc quyền..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            className="form-input"
            aria-label="Lọc theo nhóm nghiệp vụ"
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="ALL">Tất cả nhóm chức năng</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearchTerm('');
                setMethodFilter('ALL');
                setGroupFilter('ALL');
              }}
            >
              <RotateCcw size={15} />
              <span>Đặt lại</span>
            </button>
          )}
        </div>
      </div>

      <div className="white-card" style={{ overflowX: 'auto', padding: '8px 0' }}>
        {loading ? (
          <p style={{ margin: '16px 20px', color: 'var(--color-muted)' }}>
            Đang tải danh mục REST API từ Spring Boot...
          </p>
        ) : filteredEndpoints.length === 0 ? (
          <div className="empty-state-box" style={{ border: 'none' }}>
            <h3 style={{ margin: 0 }}>Không tìm thấy endpoint phù hợp</h3>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
              Thử đổi từ khóa hoặc đặt lại bộ lọc phương thức / nhóm nghiệp vụ.
            </p>
          </div>
        ) : (
          <table className="api-docs-table">
            <thead>
              <tr>
                <th>Phương thức</th>
                <th>Đường dẫn Endpoint</th>
                <th>Nhóm nghiệp vụ</th>
                <th>Phân quyền</th>
                <th>Mô tả nghiệp vụ</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {filteredEndpoints.map((ep) => {
                const key = `${ep.method}-${ep.path}`;
                const badgeStyle = METHOD_BADGE_STYLE[ep.method] || METHOD_BADGE_STYLE.GET;
                const copied = copiedKey === key;
                return (
                  <tr key={key}>
                    <td>
                      <span className="api-method-badge" style={badgeStyle}>
                        {ep.method}
                      </span>
                    </td>
                    <td>
                      <code style={{ fontSize: '12.5px', fontWeight: 600 }}>{ep.path}</code>
                    </td>
                    <td>{ep.nhom}</td>
                    <td>
                      <span
                        className="status-pill"
                        style={{ backgroundColor: 'var(--color-surface)', color: 'var(--color-text)' }}
                      >
                        {ep.phanQuyen}
                      </span>
                    </td>
                    <td>{ep.moTa}</td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleCopyPath(ep)}
                      >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copied ? 'Đã chép' : 'Sao chép'}</span>
                      </button>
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
