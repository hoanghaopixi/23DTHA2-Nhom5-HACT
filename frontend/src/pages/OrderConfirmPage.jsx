import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  LogIn,
  MapPin,
  Phone,
  ShoppingBag,
  Tag,
  User,
} from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../utils/format';
import { apiApplyVoucher, apiPlaceOrder, apiSandboxPayment } from '../services/api';
import {
  PAYMENT_METHODS,
  VN_PHONE_REGEX,
  formatMissingEndpointNotice,
  isMissingEndpointError,
} from '../utils/orderHelpers';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

// HN5-1133: Tạo trang xác nhận đơn hàng (Figma MH-02 / Xác nhận đơn hàng)
export default function OrderConfirmPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const {
    cartItems,
    totalCartCount,
    getVariantBySku,
    clearCart,
    refreshStoreData,
  } = useStore();

  const initialVoucher = location.state?.appliedVoucher || null;

  const [tenkhachhang, setTenkhachhang] = useState(user?.hoten || '');
  const [sodienthoai, setSodienthoai] = useState(user?.sodienthoai || '');
  const [diachigiaohang, setDiachigiaohang] = useState(user?.diachi || '');
  const [ghichu, setGhichu] = useState('');
  const [phuongthucthanhtoan, setPhuongthucthanhtoan] = useState('SANDBOX_CHUYEN_KHOAN');

  const [voucherInput, setVoucherInput] = useState(initialVoucher?.code || '');
  const [appliedVoucher, setAppliedVoucher] = useState(initialVoucher);
  const [applyingVoucher, setApplyingVoucher] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setTenkhachhang((prev) => prev || user.hoten || '');
    setSodienthoai((prev) => prev || user.sodienthoai || '');
    setDiachigiaohang((prev) => prev || user.diachi || '');
  }, [user]);

  const enrichedItems = cartItems.map((item) => {
    const liveVariant = getVariantBySku(item.sku)?.variant;
    const unitPrice = liveVariant ? liveVariant.price : item.price;
    const liveStock =
      liveVariant && typeof liveVariant.stock === 'number'
        ? liveVariant.stock
        : typeof item.stock === 'number'
        ? item.stock
        : 0;
    return {
      ...item,
      variantId: liveVariant?.id ?? item.variantId ?? null,
      unitPrice,
      liveStock,
      lineTotal: unitPrice * item.quantity,
      hasStockIssue: liveStock <= 0 || item.quantity > liveStock,
    };
  });

  const subtotal = enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const discount = appliedVoucher
    ? Math.min(subtotal, Number(appliedVoucher.discount || 0))
    : 0;
  const total = Math.max(0, subtotal - discount);
  const anyStockIssue = enrichedItems.some((i) => i.hasStockIssue);

  const handleApplyVoucher = async (e) => {
    e.preventDefault();
    const code = voucherInput.trim().toUpperCase();
    setErrorMsg('');
    setNoticeMsg('');
    if (!code) {
      setErrorMsg('Vui lòng nhập mã giảm giá.');
      return;
    }
    setApplyingVoucher(true);
    try {
      const res = await apiApplyVoucher(code, subtotal);
      const amount = Number(res.tiengiam ?? res.discount ?? 0);
      setAppliedVoucher({
        code: res.magiamgia || code,
        discount: amount,
      });
      setNoticeMsg(res.message || `Đã áp dụng mã ${code} (-${formatVND(amount)}).`);
    } catch (err) {
      setAppliedVoucher(null);
      setErrorMsg(formatMissingEndpointNotice('POST /api/khuyen-mai/ap-dung', err));
    } finally {
      setApplyingVoucher(false);
    }
  };

  const validateForm = () => {
    const errs = {};
    if (!tenkhachhang.trim()) {
      errs.tenkhachhang = 'Vui lòng nhập họ tên người nhận.';
    }
    const cleanPhone = sodienthoai.trim();
    if (!cleanPhone) {
      errs.sodienthoai = 'Vui lòng nhập số điện thoại nhận hàng.';
    } else if (!VN_PHONE_REGEX.test(cleanPhone)) {
      errs.sodienthoai = 'Số điện thoại cần 10–11 chữ số, bắt đầu bằng 0 hoặc +84.';
    }
    if (!diachigiaohang.trim()) {
      errs.diachigiaohang = 'Vui lòng nhập địa chỉ giao hàng chi tiết.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setNoticeMsg('');

    if (enrichedItems.length === 0) {
      setErrorMsg('Giỏ hàng đang trống.');
      return;
    }
    if (anyStockIssue) {
      setErrorMsg('Một số biến thể không đủ tồn kho. Vui lòng quay lại giỏ hàng để điều chỉnh.');
      return;
    }
    if (!validateForm()) return;

    const payload = {
      tenkhachhang: tenkhachhang.trim(),
      sodienthoai: sodienthoai.trim(),
      diachigiaohang: diachigiaohang.trim(),
      nguonban: 'WEBSITE',
      cachghinhan: 'WEBSITE',
      magiamgia: appliedVoucher?.code || null,
      tamtinh: subtotal,
      tiengiam: discount,
      tongtien: total,
      phuongthucthanhtoan,
      ghichu: ghichu.trim() || null,
      chitiet: enrichedItems.map((item) => ({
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
      const orderRes = await apiPlaceOrder(payload);
      const createdOrder = orderRes.donHang || orderRes.order || orderRes;
      const orderCode = createdOrder.madon || orderRes.madon || '';
      let paymentStatus =
        orderRes.trangthaithanhtoan ||
        createdOrder.trangthaithanhtoan ||
        (phuongthucthanhtoan === 'COD' ? 'CHUA_THANH_TOAN' : 'CHO_XU_LY');
      let transactionCode = orderRes.magiaodich || orderRes.thanhtoan?.magiaodich || '';
      let paymentReason = orderRes.lydo || orderRes.message || '';

      // Nếu chọn thanh toán Sandbox và đơn hàng chưa hoàn tất bước thanh toán, gọi thêm API Sandbox
      if (
        phuongthucthanhtoan !== 'COD' &&
        paymentStatus !== 'DA_THANH_TOAN' &&
        paymentStatus !== 'THANH_CONG' &&
        paymentStatus !== 'THAT_BAI' &&
        orderCode
      ) {
        try {
          const payRes = await apiSandboxPayment({
            madon: orderCode,
            phuongthuc: phuongthucthanhtoan,
            sotien: total,
          });
          paymentStatus = payRes.trangthai || payRes.trangthaithanhtoan || paymentStatus;
          transactionCode = payRes.magiaodich || transactionCode;
          paymentReason = payRes.message || payRes.ghichu || paymentReason;
        } catch (payErr) {
          if (!isMissingEndpointError(payErr)) {
            paymentStatus = 'THAT_BAI';
            paymentReason = payErr.message;
          }
        }
      }

      await clearCart();
      await refreshStoreData();

      const mappedResultStatus =
        paymentStatus === 'DA_THANH_TOAN' || paymentStatus === 'THANH_CONG'
          ? 'THANH_CONG'
          : paymentStatus === 'THAT_BAI'
          ? 'THAT_BAI'
          : 'CHO_XU_LY';

      const qs = new URLSearchParams({
        maDon: orderCode,
        trangThai: mappedResultStatus,
        phuongThuc: phuongthucthanhtoan,
        ...(transactionCode ? { maGiaoDich: transactionCode } : {}),
      });

      navigate(`/ket-qua-thanh-toan?${qs.toString()}`, {
        replace: true,
        state: {
          maDon: orderCode,
          trangThai: mappedResultStatus,
          maGiaoDich: transactionCode,
          phuongThuc: phuongthucthanhtoan,
          soTien: total,
          lyDo: paymentReason,
          orderSnapshot: {
            code: orderCode,
            customerName: payload.tenkhachhang,
            phone: payload.sodienthoai,
            address: payload.diachigiaohang,
            subtotal,
            discount,
            total,
            voucherCode: appliedVoucher?.code || null,
            items: enrichedItems,
          },
        },
      });
    } catch (err) {
      setErrorMsg(formatMissingEndpointNotice('POST /api/don-hang', err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false} showCartCount>
      <div className="page-narrow">
        <div style={{ marginBottom: '12px' }}>
          <Link to="/gio-hang" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Quay lại giỏ hàng</span>
          </Link>
        </div>

        <p className="eyebrow-crimson" style={{ marginBottom: '8px' }}>
          GIỎ HÀNG / XÁC NHẬN ĐƠN HÀNG
        </p>
        <h1 className="page-title-lg">Xác nhận đơn hàng</h1>

        {errorMsg && (
          <div className="toast-banner" style={{ marginBottom: '16px' }} role="alert">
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

        {noticeMsg && (
          <div className="notice-success-bar" style={{ marginBottom: '16px' }}>
            {noticeMsg}
          </div>
        )}

        {enrichedItems.length === 0 ? (
          <div className="empty-state-box">
            <ShoppingBag size={36} color="var(--color-muted)" />
            <h2 style={{ margin: 0, fontSize: '20px' }}>Không có sản phẩm để xác nhận</h2>
            <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
              Giỏ hàng của bạn hiện đang trống. Hãy chọn sản phẩm trước khi tiến hành đặt hàng.
            </p>
            <Link to="/danh-muc" className="btn btn-primary">
              Xem danh mục sản phẩm
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="two-col-summary" noValidate>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {!isAuthenticated && (
                <div className="surface-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '14px', color: 'var(--color-muted)' }}>
                    Đăng nhập tài khoản HACT để tự điền địa chỉ nhận hàng và lưu lịch sử đơn mua.
                  </span>
                  <Link
                    to="/dang-nhap"
                    state={{ from: '/xac-nhan-don-hang' }}
                    className="btn btn-secondary btn-sm"
                  >
                    <LogIn size={15} />
                    <span>Đăng nhập</span>
                  </Link>
                </div>
              )}

              {/* Thông tin giao nhận */}
              <section className="white-card">
                <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                  Thông tin giao nhận
                </h2>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-label" htmlFor="oc-name">
                      Họ tên người nhận *
                    </label>
                    <div className="input-icon-wrap">
                      <User size={16} className="input-left-icon" />
                      <input
                        id="oc-name"
                        className="form-input form-input--with-icon"
                        placeholder="Nhập họ tên người nhận"
                        value={tenkhachhang}
                        onChange={(e) => {
                          setTenkhachhang(e.target.value);
                          setFieldErrors((p) => ({ ...p, tenkhachhang: '' }));
                        }}
                      />
                    </div>
                    {fieldErrors.tenkhachhang && (
                      <span className="field-error-text">{fieldErrors.tenkhachhang}</span>
                    )}
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="oc-phone">
                      Số điện thoại *
                    </label>
                    <div className="input-icon-wrap">
                      <Phone size={16} className="input-left-icon" />
                      <input
                        id="oc-phone"
                        type="tel"
                        className="form-input form-input--with-icon"
                        placeholder="VD: 0901234567"
                        value={sodienthoai}
                        onChange={(e) => {
                          setSodienthoai(e.target.value);
                          setFieldErrors((p) => ({ ...p, sodienthoai: '' }));
                        }}
                      />
                    </div>
                    {fieldErrors.sodienthoai && (
                      <span className="field-error-text">{fieldErrors.sodienthoai}</span>
                    )}
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="oc-address">
                    Địa chỉ giao hàng *
                  </label>
                  <div className="input-icon-wrap">
                    <MapPin size={16} className="input-left-icon" />
                    <input
                      id="oc-address"
                      className="form-input form-input--with-icon"
                      placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                      value={diachigiaohang}
                      onChange={(e) => {
                        setDiachigiaohang(e.target.value);
                        setFieldErrors((p) => ({ ...p, diachigiaohang: '' }));
                      }}
                    />
                  </div>
                  {fieldErrors.diachigiaohang && (
                    <span className="field-error-text">{fieldErrors.diachigiaohang}</span>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="oc-note">
                    Ghi chú đơn hàng (tùy chọn)
                  </label>
                  <textarea
                    id="oc-note"
                    rows={2}
                    className="form-input"
                    style={{ minHeight: '72px', resize: 'vertical' }}
                    placeholder="Ghi chú giờ giao hàng hoặc yêu cầu đóng gói..."
                    value={ghichu}
                    onChange={(e) => setGhichu(e.target.value)}
                  />
                </div>
              </section>

              {/* Phương thức thanh toán */}
              <section className="white-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CreditCard size={18} color="var(--color-primary)" />
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                    Phương thức thanh toán
                  </h2>
                </div>

                <div className="payment-method-list">
                  {PAYMENT_METHODS.map((method) => {
                    const active = phuongthucthanhtoan === method.value;
                    return (
                      <label
                        key={method.value}
                        className={`payment-method-option ${active ? 'active' : ''}`}
                      >
                        <input
                          type="radio"
                          name="phuongthucthanhtoan"
                          value={method.value}
                          checked={active}
                          onChange={() => setPhuongthucthanhtoan(method.value)}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <strong style={{ fontSize: '14px' }}>{method.label}</strong>
                          <span style={{ fontSize: '13px', color: 'var(--color-muted)' }}>
                            {method.description}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </section>

              {/* Danh sách sản phẩm xác nhận */}
              <section className="white-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
                    Sản phẩm trong đơn ({totalCartCount})
                  </h2>
                  <Link to="/gio-hang" className="link-inline-btn">
                    Chỉnh sửa giỏ hàng
                  </Link>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {enrichedItems.map((item) => (
                    <div key={item.sku} className="surface-card cart-item-card" style={{ padding: '14px' }}>
                      <img
                        src={item.image}
                        alt={item.name}
                        className="cart-item-thumb"
                        style={{ width: '58px', height: '74px' }}
                      />
                      <div className="cart-item-body">
                        <div className="cart-item-top">
                          <span className="cart-item-name" style={{ fontSize: '15px' }}>
                            {item.name}
                          </span>
                          <strong>{formatVND(item.lineTotal)}</strong>
                        </div>
                        <p className="cart-item-meta" style={{ fontSize: '13px' }}>
                          {item.sku} · {item.color} / {item.size}
                        </p>
                        <p className="cart-item-meta" style={{ fontSize: '13px' }}>
                          {item.quantity} × {formatVND(item.unitPrice)}
                        </p>
                        {item.hasStockIssue && (
                          <p className="detail-stock detail-stock--out" style={{ fontSize: '13px' }}>
                            Tồn kho không đủ (hiện còn {item.liveStock} chiếc)
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Tóm tắt thanh toán */}
            <aside className="summary-card">
              <h2 className="summary-card-title">Tóm tắt đơn</h2>

              <div className="voucher-row">
                <div className="input-icon-wrap" style={{ flex: 1 }}>
                  <Tag size={16} className="input-left-icon" />
                  <input
                    type="text"
                    className="form-input form-input--with-icon"
                    placeholder="Nhập mã giảm giá"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={applyingVoucher}
                  onClick={handleApplyVoucher}
                >
                  {applyingVoucher ? '...' : 'Áp dụng'}
                </button>
              </div>

              {appliedVoucher && (
                <div className="summary-row" style={{ fontSize: '13px' }}>
                  <span style={{ color: '#1b5e20', fontWeight: 600 }}>
                    Mã đang áp dụng: {appliedVoucher.code}
                  </span>
                  <button
                    type="button"
                    className="link-inline-btn"
                    onClick={() => {
                      setAppliedVoucher(null);
                      setVoucherInput('');
                    }}
                  >
                    Gỡ mã
                  </button>
                </div>
              )}

              <div className="summary-row">
                <span style={{ color: 'var(--color-muted)' }}>Tạm tính</span>
                <strong>{formatVND(subtotal)}</strong>
              </div>
              <div className="summary-row">
                <span style={{ color: 'var(--color-muted)' }}>Giảm giá</span>
                <strong>{discount > 0 ? `-${formatVND(discount)}` : formatVND(0)}</strong>
              </div>
              <div className="summary-row">
                <span style={{ color: 'var(--color-muted)' }}>Phí vận chuyển</span>
                <strong>Miễn phí</strong>
              </div>
              <div className="summary-row summary-row--total">
                <span>Tổng phải trả</span>
                <span className="summary-total-price">{formatVND(total)}</span>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full"
                style={{ marginTop: '4px' }}
                disabled={submitting || anyStockIssue}
              >
                <CheckCircle2 size={18} />
                <span>
                  {submitting
                    ? 'Đang xử lý đơn hàng...'
                    : phuongthucthanhtoan === 'COD'
                    ? 'Xác nhận đặt hàng (COD)'
                    : 'Đặt hàng & Thanh toán'}
                </span>
              </button>

              <Link to="/gio-hang" className="btn btn-secondary btn-full">
                Quay lại giỏ hàng
              </Link>
            </aside>
          </form>
        )}
      </div>
    </StoreLayout>
  );
}
