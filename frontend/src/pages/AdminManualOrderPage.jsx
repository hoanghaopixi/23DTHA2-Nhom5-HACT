import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, Save, Trash2 } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import { apiAdminCreateOrder } from '../services/api';
import {
  ORDER_CHANNELS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  VN_PHONE_REGEX,
  formatMissingEndpointNotice,
  getChannelLabel,
  saveImportResult,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

const STORE_DEFAULT_ADDRESS = 'Mua trực tiếp tại cửa hàng HACT Quận 1';

// HN5-1184: Tạo form nhập đơn thủ công (Multichannel Orders)
export default function AdminManualOrderPage() {
  const navigate = useNavigate();
  const { products, orders, loading, refreshStoreData } = useStore();

  const [nguonban, setNguonban] = useState('TAI_CUA_HANG');
  const [madonngoai, setMadonngoai] = useState('');
  const [tenkhachhang, setTenkhachhang] = useState('');
  const [sodienthoai, setSodienthoai] = useState('');
  const [diachigiaohang, setDiachigiaohang] = useState(STORE_DEFAULT_ADDRESS);
  const [trangthaithanhtoan, setTrangthaithanhtoan] = useState('DA_THANH_TOAN');
  const [trangthaidon, setTrangthaidon] = useState('DA_XAC_NHAN');
  const [tiengiam, setTiengiam] = useState('0');
  const [ghichu, setGhichu] = useState('');

  // Bộ chọn sản phẩm & biến thể SKU thật từ MySQL
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedSku, setSelectedSku] = useState('');
  const [addQty, setAddQty] = useState('1');
  const [lineItems, setLineItems] = useState([]);

  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const activeProducts = useMemo(
    () => products.filter((p) => p.status !== 'Ngừng bán' && (p.variants || []).length > 0),
    [products]
  );

  useEffect(() => {
    if (activeProducts.length === 0) return;
    if (!selectedProductId || !activeProducts.some((p) => p.id === selectedProductId)) {
      const first = activeProducts[0];
      setSelectedProductId(first.id);
      setSelectedSku(first.variants[0]?.sku || '');
    }
  }, [activeProducts, selectedProductId]);

  const currentProduct = useMemo(
    () => activeProducts.find((p) => p.id === selectedProductId) || null,
    [activeProducts, selectedProductId]
  );

  const currentVariant = useMemo(
    () =>
      currentProduct?.variants.find((v) => v.sku === selectedSku) ||
      currentProduct?.variants[0] ||
      null,
    [currentProduct, selectedSku]
  );

  const handleChannelChange = (nextChannel) => {
    setNguonban(nextChannel);
    if (nextChannel === 'TAI_CUA_HANG' && !diachigiaohang.trim()) {
      setDiachigiaohang(STORE_DEFAULT_ADDRESS);
    } else if (nextChannel !== 'TAI_CUA_HANG' && diachigiaohang === STORE_DEFAULT_ADDRESS) {
      setDiachigiaohang('');
    }
    setFieldErrors((p) => ({ ...p, madonngoai: '' }));
  };

  const handleProductChange = (prodId) => {
    setSelectedProductId(prodId);
    const found = activeProducts.find((p) => p.id === prodId);
    setSelectedSku(found?.variants[0]?.sku || '');
    setAddQty('1');
  };

  const handleAddLine = () => {
    setErrorMsg('');
    if (!currentProduct || !currentVariant) {
      setErrorMsg('Chưa có dữ liệu sản phẩm/SKU để thêm vào đơn.');
      return;
    }

    const qty = Number(addQty);
    if (!Number.isInteger(qty) || qty < 1) {
      setErrorMsg('Số lượng thêm phải là số nguyên từ 1 trở lên.');
      return;
    }

    const stock = Number(currentVariant.stock || 0);
    if (stock <= 0) {
      setErrorMsg(`Biến thể ${currentVariant.sku} hiện đã hết hàng trong kho.`);
      return;
    }

    const existing = lineItems.find((i) => i.sku === currentVariant.sku);
    const nextQty = (existing ? existing.quantity : 0) + qty;
    if (nextQty > stock) {
      setErrorMsg(
        `Tổng số lượng cho ${currentVariant.sku} (${nextQty}) vượt quá tồn kho hiện có (${stock} chiếc).`
      );
      return;
    }

    if (existing) {
      setLineItems((prev) =>
        prev.map((item) =>
          item.sku === currentVariant.sku ? { ...item, quantity: nextQty } : item
        )
      );
    } else {
      setLineItems((prev) => [
        ...prev,
        {
          variantId: currentVariant.id,
          productId: currentProduct.id,
          name: currentProduct.name,
          sku: currentVariant.sku,
          color: currentVariant.color,
          size: currentVariant.size,
          unitPrice: currentVariant.price,
          stock,
          quantity: qty,
        },
      ]);
    }
    setAddQty('1');
    setFieldErrors((p) => ({ ...p, items: '' }));
  };

  const handleUpdateLineQty = (sku, delta) => {
    setErrorMsg('');
    setLineItems((prev) =>
      prev.map((item) => {
        if (item.sku !== sku) return item;
        const next = item.quantity + delta;
        if (next < 1) return item;
        if (next > item.stock) {
          setErrorMsg(`${sku} chỉ còn ${item.stock} chiếc trong kho.`);
          return item;
        }
        return { ...item, quantity: next };
      })
    );
  };

  const handleRemoveLine = (sku) => {
    setLineItems((prev) => prev.filter((item) => item.sku !== sku));
  };

  const subtotal = lineItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const parsedDiscount = Math.max(0, Number(tiengiam) || 0);
  const effectiveDiscount = Math.min(subtotal, parsedDiscount);
  const total = Math.max(0, subtotal - effectiveDiscount);

  const validateForm = () => {
    const errs = {};
    if (!tenkhachhang.trim()) {
      errs.tenkhachhang = 'Vui lòng nhập tên khách hàng.';
    }
    const cleanPhone = sodienthoai.trim();
    if (!cleanPhone) {
      errs.sodienthoai = 'Vui lòng nhập số điện thoại khách hàng.';
    } else if (!VN_PHONE_REGEX.test(cleanPhone)) {
      errs.sodienthoai = 'Số điện thoại cần 10–11 chữ số, bắt đầu bằng 0 hoặc +84.';
    }
    if (!diachigiaohang.trim()) {
      errs.diachigiaohang = 'Vui lòng nhập địa chỉ giao hàng hoặc địa điểm mua.';
    }
    const extCode = madonngoai.trim();
    if (extCode) {
      const duplicate = orders.find(
        (o) =>
          o.rawChannel === nguonban &&
          o.externalCode &&
          o.externalCode.toLowerCase() === extCode.toLowerCase()
      );
      if (duplicate) {
        errs.madonngoai = `Mã đơn ngoài "${extCode}" đã tồn tại trên kênh ${getChannelLabel(
          nguonban
        )} (đơn ${duplicate.code}).`;
      }
    }
    if (lineItems.length === 0) {
      errs.items = 'Vui lòng thêm ít nhất 1 biến thể SKU vào đơn hàng.';
    }
    if (Number(tiengiam) < 0 || Number.isNaN(Number(tiengiam))) {
      errs.tiengiam = 'Tiền giảm không hợp lệ.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validateForm()) return;

    const payload = {
      tenkhachhang: tenkhachhang.trim(),
      sodienthoai: sodienthoai.trim(),
      diachigiaohang: diachigiaohang.trim(),
      nguonban,
      cachghinhan: 'NHAP_TAY',
      madonngoai: madonngoai.trim() || null,
      tamtinh: subtotal,
      tiengiam: effectiveDiscount,
      tongtien: total,
      trangthaidon,
      trangthaithanhtoan,
      ghichu: ghichu.trim() || null,
      chitiet: lineItems.map((item) => ({
        mabienthe: item.variantId,
        masku: item.sku,
        tensanpham: item.name,
        mausac: item.color,
        kichco: item.size,
        soluong: item.quantity,
        dongia: item.unitPrice,
      })),
    };

    setSubmitting(true);
    try {
      const res = await apiAdminCreateOrder(payload);
      const created = res?.donHang || res?.order || res;
      const createdCode = created?.madon || res?.madon || '';

      const importSummary = {
        source: 'Nhập đơn thủ công',
        fileName: 'Biểu mẫu nhập tay',
        createdAt: new Date().toLocaleString('vi-VN'),
        totalRows: 1,
        successCount: 1,
        failedCount: 0,
        totalAmount: total,
        rows: [
          {
            rowNumber: 1,
            orderCode: createdCode,
            externalCode: payload.madonngoai || '—',
            channel: getChannelLabel(nguonban),
            customerName: payload.tenkhachhang,
            skuSummary: lineItems.map((i) => `${i.sku} × ${i.quantity}`).join(', '),
            total,
            status: 'SUCCESS',
            message: res?.message || 'Đã tạo đơn hàng thủ công thành công.',
          },
        ],
      };

      saveImportResult(importSummary);
      await refreshStoreData();
      navigate('/quan-tri/don-hang/ket-qua-nhap', { state: importSummary });
    } catch (err) {
      setErrorMsg(formatMissingEndpointNotice('POST /api/quan-tri/don-hang', err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout
      activeMenu="orders"
      breadcrumb="HACT.  /  Vận hành cửa hàng  /  Nhập đơn thủ công"
    >
      <Link to="/quan-tri/don-hang" className="back-nav-link">
        <ArrowLeft size={16} />
        <span>Quay lại bảng đơn hàng đa kênh</span>
      </Link>

      <div className="admin-page-header">
        <h1 className="admin-page-title">Nhập đơn hàng thủ công</h1>
        <div className="admin-header-actions">
          <Link to="/quan-tri/don-hang/nhap-tep" className="btn btn-secondary">
            Nhập đơn từ tệp CSV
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

      <form onSubmit={handleSubmit} className="admin-edit-grid" noValidate>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Thông tin nguồn bán & khách hàng */}
          <section className="white-card">
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Thông tin kênh bán &amp; khách hàng
            </h2>

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="mo-channel">
                  Nguồn bán *
                </label>
                <select
                  id="mo-channel"
                  className="form-input"
                  value={nguonban}
                  onChange={(e) => handleChannelChange(e.target.value)}
                >
                  {ORDER_CHANNELS.map((ch) => (
                    <option key={ch.value} value={ch.value}>
                      {ch.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="mo-ext">
                  Mã đơn ngoài (nếu có)
                </label>
                <input
                  id="mo-ext"
                  className="form-input"
                  placeholder="VD: FB-20261220-01 hoặc mã sàn"
                  value={madonngoai}
                  onChange={(e) => {
                    setMadonngoai(e.target.value);
                    setFieldErrors((p) => ({ ...p, madonngoai: '' }));
                  }}
                />
                {fieldErrors.madonngoai && (
                  <span className="field-error-text">{fieldErrors.madonngoai}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="mo-customer">
                  Tên khách hàng *
                </label>
                <input
                  id="mo-customer"
                  className="form-input"
                  placeholder="Nhập họ tên khách hàng"
                  value={tenkhachhang}
                  onChange={(e) => {
                    setTenkhachhang(e.target.value);
                    setFieldErrors((p) => ({ ...p, tenkhachhang: '' }));
                  }}
                />
                {fieldErrors.tenkhachhang && (
                  <span className="field-error-text">{fieldErrors.tenkhachhang}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="mo-phone">
                  Số điện thoại *
                </label>
                <input
                  id="mo-phone"
                  type="tel"
                  className="form-input"
                  placeholder="VD: 0901234567"
                  value={sodienthoai}
                  onChange={(e) => {
                    setSodienthoai(e.target.value);
                    setFieldErrors((p) => ({ ...p, sodienthoai: '' }));
                  }}
                />
                {fieldErrors.sodienthoai && (
                  <span className="field-error-text">{fieldErrors.sodienthoai}</span>
                )}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="mo-status">
                  Trạng thái đơn ban đầu
                </label>
                <select
                  id="mo-status"
                  className="form-input"
                  value={trangthaidon}
                  onChange={(e) => setTrangthaidon(e.target.value)}
                >
                  {ORDER_STATUS_OPTIONS.filter((s) => s.value !== 'DA_HUY').map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="mo-pay">
                  Trạng thái thanh toán
                </label>
                <select
                  id="mo-pay"
                  className="form-input"
                  value={trangthaithanhtoan}
                  onChange={(e) => setTrangthaithanhtoan(e.target.value)}
                >
                  {PAYMENT_STATUS_OPTIONS.filter((p) => p.value !== 'THAT_BAI').map(
                    (ps) => (
                      <option key={ps.value} value={ps.value}>
                        {ps.label}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="mo-address">
                Địa chỉ giao hàng *
              </label>
              <input
                id="mo-address"
                className="form-input"
                placeholder="Nhập địa chỉ nhận hàng hoặc địa điểm mua tại cửa hàng"
                value={diachigiaohang}
                onChange={(e) => {
                  setDiachigiaohang(e.target.value);
                  setFieldErrors((p) => ({ ...p, diachigiaohang: '' }));
                }}
              />
              {fieldErrors.diachigiaohang && (
                <span className="field-error-text">{fieldErrors.diachigiaohang}</span>
              )}
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="mo-note">
                Ghi chú vận hành
              </label>
              <textarea
                id="mo-note"
                rows={2}
                className="form-input"
                style={{ minHeight: '72px', resize: 'vertical' }}
                placeholder="Ghi chú thêm về kênh đặt hàng hoặc yêu cầu giao nhận..."
                value={ghichu}
                onChange={(e) => setGhichu(e.target.value)}
              />
            </div>
          </section>

          {/* Chọn sản phẩm & biến thể SKU */}
          <section className="white-card">
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Sản phẩm &amp; biến thể SKU
            </h2>

            {loading ? (
              <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                Đang tải danh sách sản phẩm từ hệ thống...
              </p>
            ) : activeProducts.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--color-primary)', fontSize: '14px' }}>
                Không có dữ liệu sản phẩm từ Backend. Vui lòng kiểm tra kết nối API sản phẩm.
              </p>
            ) : (
              <div className="manual-sku-picker">
                <div className="form-field" style={{ flex: 1.4, minWidth: '200px' }}>
                  <label className="form-label" htmlFor="mo-prod">
                    Mẫu sản phẩm
                  </label>
                  <select
                    id="mo-prod"
                    className="form-input"
                    value={selectedProductId}
                    onChange={(e) => handleProductChange(e.target.value)}
                  >
                    {activeProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field" style={{ flex: 1.5, minWidth: '220px' }}>
                  <label className="form-label" htmlFor="mo-sku">
                    Biến thể (SKU)
                  </label>
                  <select
                    id="mo-sku"
                    className="form-input"
                    value={selectedSku}
                    onChange={(e) => setSelectedSku(e.target.value)}
                  >
                    {(currentProduct?.variants || []).map((v) => (
                      <option key={v.sku} value={v.sku} disabled={v.stock <= 0}>
                        {v.sku} · {v.color}/{v.size} · {formatVND(v.price)} (tồn: {v.stock})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field" style={{ width: '92px' }}>
                  <label className="form-label" htmlFor="mo-qty">
                    SL
                  </label>
                  <input
                    id="mo-qty"
                    type="number"
                    min={1}
                    max={Math.max(1, currentVariant?.stock || 1)}
                    className="form-input"
                    value={addQty}
                    onChange={(e) => setAddQty(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ alignSelf: 'flex-end' }}
                  onClick={handleAddLine}
                >
                  <Plus size={16} />
                  <span>Thêm SKU</span>
                </button>
              </div>
            )}

            {fieldErrors.items && (
              <span className="field-error-text">{fieldErrors.items}</span>
            )}

            {lineItems.length > 0 && (
              <div style={{ overflowX: 'auto', marginTop: '8px' }}>
                <table className="data-table" style={{ minWidth: '560px' }}>
                  <thead>
                    <tr>
                      <th>Sản phẩm / SKU</th>
                      <th>Đơn giá</th>
                      <th>Số lượng</th>
                      <th>Thành tiền</th>
                      <th>Xóa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item) => (
                      <tr key={item.sku}>
                        <td>
                          <strong>{item.name}</strong>
                          <div style={{ fontSize: '12px', color: 'var(--color-muted)' }}>
                            {item.sku} · {item.color}/{item.size} (tồn {item.stock})
                          </div>
                        </td>
                        <td>{formatVND(item.unitPrice)}</td>
                        <td>
                          <div className="qty-stepper" style={{ gap: '6px' }}>
                            <button
                              type="button"
                              className="qty-btn"
                              style={{ width: '34px', height: '34px' }}
                              disabled={item.quantity <= 1}
                              onClick={() => handleUpdateLineQty(item.sku, -1)}
                            >
                              <Minus size={14} />
                            </button>
                            <span className="qty-value">{item.quantity}</span>
                            <button
                              type="button"
                              className="qty-btn"
                              style={{ width: '34px', height: '34px' }}
                              disabled={item.quantity >= item.stock}
                              onClick={() => handleUpdateLineQty(item.sku, 1)}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </td>
                        <td>
                          <strong>{formatVND(item.unitPrice * item.quantity)}</strong>
                        </td>
                        <td>
                          <div className="table-actions-cell">
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              aria-label={`Xóa ${item.sku}`}
                              onClick={() => handleRemoveLine(item.sku)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Cột tóm tắt đơn thủ công */}
        <aside className="white-card">
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
            Tóm tắt đơn nhập tay
          </h2>

          <div className="kv-row">
            <span className="kv-key">Kênh bán</span>
            <span className="kv-val">{getChannelLabel(nguonban)}</span>
          </div>
          <div className="kv-row">
            <span className="kv-key">Số dòng SKU</span>
            <span className="kv-val">{lineItems.length}</span>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="mo-discount">
              Tiền giảm giá (₫)
            </label>
            <input
              id="mo-discount"
              type="number"
              min={0}
              className="form-input"
              value={tiengiam}
              onChange={(e) => {
                setTiengiam(e.target.value);
                setFieldErrors((p) => ({ ...p, tiengiam: '' }));
              }}
            />
            {fieldErrors.tiengiam && (
              <span className="field-error-text">{fieldErrors.tiengiam}</span>
            )}
          </div>

          <div className="summary-row">
            <span style={{ color: 'var(--color-muted)' }}>Tạm tính</span>
            <strong>{formatVND(subtotal)}</strong>
          </div>
          <div className="summary-row">
            <span style={{ color: 'var(--color-muted)' }}>Giảm giá</span>
            <strong>
              {effectiveDiscount > 0 ? `-${formatVND(effectiveDiscount)}` : formatVND(0)}
            </strong>
          </div>
          <div className="summary-row summary-row--total">
            <span>Tổng thanh toán</span>
            <span className="summary-total-price">{formatVND(total)}</span>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={submitting}
          >
            <Save size={16} />
            <span>{submitting ? 'Đang lưu đơn hàng...' : 'Lưu đơn hàng thủ công'}</span>
          </button>

          <Link to="/quan-tri/don-hang" className="btn btn-secondary btn-full">
            Hủy và quay lại
          </Link>
        </aside>
      </form>
    </AdminLayout>
  );
}
