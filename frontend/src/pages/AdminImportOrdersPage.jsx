import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  FileUp,
  Upload,
} from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import { apiAdminImportCsvOrders } from '../services/api';
import {
  CSV_TEMPLATE_HEADER,
  VN_PHONE_REGEX,
  formatMissingEndpointNotice,
  getChannelLabel,
  normalizeChannelEnum,
  parseCsvRows,
  saveImportResult,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// Trang tải tệp CSV nhập đơn đa kênh → điều hướng tới trang kết quả nhập đơn hàng (HN5-1180)
export default function AdminImportOrdersPage() {
  const navigate = useNavigate();
  const { orders, getVariantBySku, refreshStoreData } = useStore();

  const [fileName, setFileName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const parsed = useMemo(() => parseCsvRows(csvText), [csvText]);

  // Kiểm tra trước từng dòng CSV dựa trên dữ liệu thật từ MySQL (SKU, tồn kho, trùng mã đơn ngoài)
  const previewRows = useMemo(() => {
    const seenExternalKeys = new Set();
    return parsed.rows.map((row) => {
      const issues = [];
      const channelEnum = normalizeChannelEnum(row.nguonban);
      if (!channelEnum) {
        issues.push('Nguồn bán không hợp lệ (WEBSITE, TAI_CUA_HANG, FACEBOOK, ZALO, SHOPEE, TIKTOK)');
      }
      if (!row.tenkhachhang) {
        issues.push('Thiếu tên khách hàng');
      }
      if (row.sodienthoai && !VN_PHONE_REGEX.test(row.sodienthoai)) {
        issues.push('Số điện thoại sai định dạng VN');
      }
      if (!row.diachigiaohang) {
        issues.push('Thiếu địa chỉ giao hàng');
      }
      const qty = Number(row.soluong);
      if (!Number.isInteger(qty) || qty < 1) {
        issues.push('Số lượng phải là số nguyên >= 1');
      }

      const skuMatch = row.masku ? getVariantBySku(row.masku.toUpperCase()) : null;
      if (!row.masku) {
        issues.push('Thiếu mã SKU');
      } else if (!skuMatch) {
        issues.push(`Không tìm thấy mã SKU "${row.masku}" trong hệ thống`);
      } else if (Number(skuMatch.variant.stock || 0) < qty) {
        issues.push(
          `SKU ${skuMatch.variant.sku} chỉ còn ${skuMatch.variant.stock} chiếc trong kho`
        );
      }

      if (channelEnum && row.madonngoai) {
        const extKey = `${channelEnum}::${row.madonngoai.toLowerCase()}`;
        const dupInDb = orders.find(
          (o) =>
            o.rawChannel === channelEnum &&
            o.externalCode &&
            o.externalCode.toLowerCase() === row.madonngoai.toLowerCase()
        );
        if (dupInDb) {
          issues.push(`Trùng mã đơn ngoài với đơn ${dupInDb.code}`);
        } else if (seenExternalKeys.has(extKey)) {
          issues.push('Trùng mã đơn ngoài ngay trong tệp CSV');
        }
        seenExternalKeys.add(extKey);
      }

      const unitPrice = skuMatch ? Number(skuMatch.variant.price || 0) : 0;
      const estimatedTotal = Number.isInteger(qty) && qty > 0 ? unitPrice * qty : 0;

      return {
        ...row,
        channelEnum,
        channelLabel: channelEnum ? getChannelLabel(channelEnum) : row.nguonban || '—',
        qty: Number.isInteger(qty) ? qty : row.soluong,
        estimatedTotal,
        valid: issues.length === 0,
        issues,
      };
    });
  }, [parsed.rows, getVariantBySku, orders]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ''));
    };
    reader.onerror = () => {
      setErrorMsg('Không thể đọc tệp CSV đã chọn.');
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([`\uFEFF${CSV_TEMPLATE_HEADER}\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau_nhap_don_hang_HACT.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSubmit = async () => {
    setErrorMsg('');
    if (!csvText.trim() || previewRows.length === 0) {
      setErrorMsg('Vui lòng chọn tệp CSV hoặc dán nội dung có ít nhất 1 dòng đơn hàng.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiAdminImportCsvOrders(csvText);

      // Chuẩn hóa phản hồi từ Backend về cấu trúc hiển thị kết quả nhập đơn (HN5-1180)
      const rawResults = Array.isArray(res?.ketQua)
        ? res.ketQua
        : Array.isArray(res?.chiTiet)
        ? res.chiTiet
        : Array.isArray(res?.rows)
        ? res.rows
        : null;

      let resultRows = [];
      if (rawResults) {
        resultRows = rawResults.map((r, idx) => {
          const isOk =
            r.thanhCong === true ||
            r.status === 'SUCCESS' ||
            r.trangThai === 'THANH_CONG';
          return {
            rowNumber: r.dong ?? r.rowNumber ?? idx + 2,
            orderCode: r.madon || r.maDon || r.orderCode || '',
            externalCode: r.madonngoai || r.externalCode || '—',
            channel: getChannelLabel(r.nguonban || r.channel),
            customerName: r.tenkhachhang || r.customerName || '—',
            skuSummary: r.masku
              ? `${r.masku} × ${r.soluong || 1}`
              : r.skuSummary || '—',
            total: Number(r.tongtien ?? r.total ?? 0),
            status: isOk ? 'SUCCESS' : 'FAILED',
            message: r.lydo || r.message || (isOk ? 'Nhập thành công' : 'Dòng dữ liệu không hợp lệ'),
          };
        });
      } else {
        // Trường hợp Backend chỉ trả về tổng số thành công / lỗi
        resultRows = previewRows.map((p) => ({
          rowNumber: p.rowNumber,
          orderCode: '',
          externalCode: p.madonngoai || '—',
          channel: p.channelLabel,
          customerName: p.tenkhachhang || '—',
          skuSummary: p.masku ? `${p.masku} × ${p.qty}` : '—',
          total: p.estimatedTotal,
          status: p.valid ? 'SUCCESS' : 'FAILED',
          message: p.valid ? res?.message || 'Nhập thành công' : p.issues.join('; '),
        }));
      }

      const successRows = resultRows.filter((r) => r.status === 'SUCCESS');
      const failedRows = resultRows.filter((r) => r.status !== 'SUCCESS');

      const summary = {
        source: 'Nhập đơn từ tệp CSV',
        fileName: fileName || 'Nội dung CSV dán trực tiếp',
        createdAt: new Date().toLocaleString('vi-VN'),
        totalRows: Number(res?.tongDong ?? resultRows.length),
        successCount: Number(res?.soThanhCong ?? successRows.length),
        failedCount: Number(res?.soLoi ?? failedRows.length),
        totalAmount: successRows.reduce((s, r) => s + Number(r.total || 0), 0),
        rows: resultRows,
      };

      saveImportResult(summary);
      await refreshStoreData();
      navigate('/quan-tri/don-hang/ket-qua-nhap', { state: summary });
    } catch (err) {
      setErrorMsg(
        formatMissingEndpointNotice('POST /api/quan-tri/don-hang/nhap-csv', err)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const validPreviewCount = previewRows.filter((r) => r.valid).length;
  const invalidPreviewCount = previewRows.length - validPreviewCount;

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Nhập đơn từ tệp"
    >
      <Link to="/quan-tri/don-hang" className="back-nav-link">
        <ArrowLeft size={16} />
        <span>Quay lại bảng đơn hàng đa kênh</span>
      </Link>

      <div className="admin-page-header">
        <h1 className="admin-page-title">Nhập đơn hàng từ tệp CSV</h1>
        <div className="admin-header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleDownloadTemplate}
          >
            <Download size={16} />
            <span>Tải tệp mẫu (.csv)</span>
          </button>
          <Link to="/quan-tri/don-hang/ket-qua-nhap" className="btn btn-secondary">
            <FileSpreadsheet size={16} />
            <span>Xem kết quả nhập gần nhất</span>
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="toast-banner" role="alert">
          <span>{errorMsg}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setErrorMsg('')}
          >
            Đóng
          </button>
        </div>
      )}

      <section className="white-card">
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
          Tải lên tệp CSV hoặc dán dữ liệu
        </h2>
        <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-muted)' }}>
          Cột chuẩn: <code>{CSV_TEMPLATE_HEADER}</code>
        </p>

        <div className="csv-upload-row">
          <label className="btn btn-secondary" htmlFor="csv-order-file">
            <Upload size={16} />
            <span>{fileName ? `Đã chọn: ${fileName}` : 'Chọn tệp .csv từ máy'}</span>
          </label>
          <input
            id="csv-order-file"
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          {csvText && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setCsvText('');
                setFileName('');
              }}
            >
              Xóa nội dung
            </button>
          )}
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="csv-textarea">
            Nội dung CSV
          </label>
          <textarea
            id="csv-textarea"
            rows={6}
            className="form-input"
            style={{ fontFamily: 'monospace', fontSize: '13px', minHeight: '140px' }}
            placeholder={CSV_TEMPLATE_HEADER}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />
        </div>

        <div className="admin-page-header">
          <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
            {previewRows.length > 0
              ? `Đọc được ${previewRows.length} dòng (${validPreviewCount} hợp lệ, ${invalidPreviewCount} dòng có cảnh báo).`
              : 'Chưa có dòng dữ liệu nào được đọc.'}
          </span>

          <button
            type="button"
            className="btn btn-primary"
            disabled={submitting || previewRows.length === 0}
            onClick={handleImportSubmit}
          >
            <FileUp size={16} />
            <span>
              {submitting ? 'Đang gửi nhập đơn...' : 'Tiến hành nhập đơn hàng'}
            </span>
          </button>
        </div>
      </section>

      {previewRows.length > 0 && (
        <div className="table-card">
          <h2 style={{ margin: '0 0 14px 0', fontSize: '17px', fontWeight: 700 }}>
            Xem trước &amp; kiểm tra hợp lệ ({previewRows.length} dòng)
          </h2>
          <table className="data-table">
            <thead>
              <tr>
                <th>Dòng</th>
                <th>Mã đơn ngoài</th>
                <th>Nguồn bán</th>
                <th>Khách hàng</th>
                <th>SKU × SL</th>
                <th>Ước tính</th>
                <th>Kiểm tra trước</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row) => (
                <tr key={row.rowNumber}>
                  <td>#{row.rowNumber}</td>
                  <td>{row.madonngoai || '—'}</td>
                  <td>{row.channelLabel}</td>
                  <td>
                    <div>{row.tenkhachhang || '—'}</div>
                    {row.sodienthoai && (
                      <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                        {row.sodienthoai}
                      </div>
                    )}
                  </td>
                  <td>
                    {row.masku || '—'} × {row.qty || '—'}
                  </td>
                  <td>{formatVND(row.estimatedTotal)}</td>
                  <td>
                    {row.valid ? (
                      <span
                        className="status-pill"
                        style={{ backgroundColor: '#eef6ef', color: '#1b5e20' }}
                      >
                        Hợp lệ
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span
                          className="status-pill"
                          style={{
                            backgroundColor: 'var(--color-selected)',
                            color: 'var(--color-primary)',
                          }}
                        >
                          Cần sửa
                        </span>
                        <span style={{ fontSize: '12px', color: 'var(--color-primary)' }}>
                          {row.issues.join(' · ')}
                        </span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
