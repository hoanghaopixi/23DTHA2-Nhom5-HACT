import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardCheck,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../utils/format';
import { apiApplyVoucher } from '../services/api';
import { formatMissingEndpointNotice } from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

// HN5-1127, HN5-1056, HN5-1059, HN5-1136: Trang giỏ hàng, sửa số lượng và nút xóa sản phẩm
export default function CartPage() {
  const navigate = useNavigate();
  const {
    cartItems,
    totalCartCount,
    updateCartQty,
    setCartItemQty,
    getVariantBySku,
    removeCartItem,
    clearCart,
  } = useStore();

  const [qtyDrafts, setQtyDrafts] = useState({});
  const [busySku, setBusySku] = useState('');
  const [confirmRemoveSku, setConfirmRemoveSku] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  // Mã khuyến mãi (gọi API thực POST /api/khuyen-mai/ap-dung)
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [applyingVoucher, setApplyingVoucher] = useState(false);

  const getItemLiveStock = (item) => {
    const liveVariant = getVariantBySku(item.sku)?.variant;
    if (liveVariant && typeof liveVariant.stock === 'number') {
      return liveVariant.stock;
    }
    return typeof item.stock === 'number' ? item.stock : 0;
  };

  const getItemLivePrice = (item) => {
    const liveVariant = getVariantBySku(item.sku)?.variant;
    return liveVariant ? liveVariant.price : item.price;
  };

  const clearDraft = (sku) => {
    setQtyDrafts((prev) => {
      if (!(sku in prev)) return prev;
      const next = { ...prev };
      delete next[sku];
      return next;
    });
  };

  const handleStepQty = async (item, delta) => {
    setErrorMsg('');
    setNoticeMsg('');
    setConfirmRemoveSku('');
    setBusySku(item.sku);
    clearDraft(item.sku);
    try {
      const res = await updateCartQty(item.sku, delta);
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        setNoticeMsg(`Đã cập nhật số lượng ${item.name} (${item.sku}) thành ${res.quantity}.`);
        setAppliedVoucher(null);
      }
    } finally {
      setBusySku('');
    }
  };

  const handleDraftChange = (sku, value) => {
    if (/^\d*$/.test(value)) {
      setQtyDrafts((prev) => ({ ...prev, [sku]: value }));
      setErrorMsg('');
    }
  };

  const handleCommitDraft = async (item) => {
    if (!(item.sku in qtyDrafts)) return;
    const raw = qtyDrafts[item.sku];
    clearDraft(item.sku);

    if (raw === '') {
      setErrorMsg('Vui lòng nhập số lượng hợp lệ (từ 1 trở lên).');
      return;
    }

    const parsed = Number(raw);
    if (parsed === item.quantity) return;

    setErrorMsg('');
    setNoticeMsg('');
    setBusySku(item.sku);
    try {
      const res = await setCartItemQty(item.sku, parsed);
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        setNoticeMsg(`Đã cập nhật số lượng ${item.name} (${item.sku}) thành ${res.quantity}.`);
        setAppliedVoucher(null);
      }
    } finally {
      setBusySku('');
    }
  };

  // HN5-1059 & HN5-1136: Xóa sản phẩm khỏi giỏ hàng
  const handleConfirmRemove = async (item) => {
    setErrorMsg('');
    setNoticeMsg('');
    setBusySku(item.sku);
    try {
      const res = await removeCartItem(item.sku);
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        setNoticeMsg(`Đã xóa "${item.name}" (${item.sku}) khỏi giỏ hàng.`);
        setAppliedVoucher(null);
      }
    } finally {
      setBusySku('');
      setConfirmRemoveSku('');
    }
  };

  const handleClearAll = async () => {
    setErrorMsg('');
    setNoticeMsg('');
    setClearingAll(true);
    try {
      const res = await clearCart();
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        setNoticeMsg('Đã xóa toàn bộ sản phẩm trong giỏ hàng.');
        setAppliedVoucher(null);
      }
    } finally {
      setClearingAll(false);
      setConfirmClearAll(false);
    }
  };

  const subtotal = cartItems.reduce(
    (sum, item) => sum + getItemLivePrice(item) * item.quantity,
    0
  );

  const hasStockIssue = cartItems.some((item) => {
    const liveStock = getItemLiveStock(item);
    return liveStock <= 0 || item.quantity > liveStock;
  });

  const handleApplyVoucher = async (e) => {
    e.preventDefault();
    const code = voucherInput.trim().toUpperCase();
    setErrorMsg('');
    setNoticeMsg('');
    if (!code) {
      setErrorMsg('Vui lòng nhập mã giảm giá trước khi áp dụng.');
      return;
    }
    setApplyingVoucher(true);
    try {
      const res = await apiApplyVoucher(code, subtotal);
      const discountAmount = Number(res.tiengiam ?? res.discount ?? 0);
      setAppliedVoucher({
        code: res.magiamgia || code,
        discount: discountAmount,
        message: res.message || `Đã áp dụng mã ${code}.`,
      });
      setNoticeMsg(res.message || `Đã áp dụng mã ${code} (-${formatVND(discountAmount)}).`);
    } catch (err) {
      setAppliedVoucher(null);
      setErrorMsg(formatMissingEndpointNotice('POST /api/khuyen-mai/ap-dung', err));
    } finally {
      setApplyingVoucher(false);
    }
  };

  const discount = appliedVoucher ? Math.min(subtotal, Number(appliedVoucher.discount || 0)) : 0;
  const total = Math.max(0, subtotal - discount);

  const handleProceedToConfirm = () => {
    if (hasStockIssue) {
      setErrorMsg('Một số sản phẩm trong giỏ đã hết hàng hoặc vượt tồn kho. Vui lòng điều chỉnh trước khi xác nhận đơn.');
      return;
    }
    navigate('/xac-nhan-don-hang', {
      state: { appliedVoucher },
    });
  };

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false} showCartCount>
      <div className="page-narrow">
        <div style={{ marginBottom: '12px' }}>
          <Link to="/danh-muc" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Tiếp tục mua sắm</span>
          </Link>
        </div>

        <div className="admin-page-header" style={{ marginBottom: '24px' }}>
          <div>
            <h1 className="page-title-lg" style={{ marginBottom: '4px' }}>
              Giỏ hàng
            </h1>
            {cartItems.length > 0 && (
              <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                {totalCartCount} sản phẩm · {cartItems.length} biến thể SKU
              </p>
            )}
          </div>

          {cartItems.length > 0 && (
            <div className="admin-header-actions">
              {confirmClearAll ? (
                <>
                  <span style={{ fontSize: '13px', color: 'var(--color-primary)', fontWeight: 600 }}>
                    Xóa toàn bộ giỏ hàng?
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={clearingAll}
                    onClick={handleClearAll}
                  >
                    {clearingAll ? 'Đang xóa...' : 'Xác nhận xóa hết'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={clearingAll}
                    onClick={() => setConfirmClearAll(false)}
                  >
                    Hủy
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={() => setConfirmClearAll(true)}
                >
                  <Trash2 size={15} />
                  <span>Xóa toàn bộ giỏ</span>
                </button>
              )}
            </div>
          )}
        </div>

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

        {cartItems.length === 0 ? (
          <div className="empty-state-box">
            <ShoppingBag size={36} color="var(--color-muted)" />
            <h2 style={{ margin: 0, fontSize: '20px' }}>Giỏ hàng của bạn đang trống</h2>
            <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
              Hãy chọn mẫu thời trang và biến thể màu sắc, kích cỡ yêu thích để thêm vào giỏ.
            </p>
            <Link to="/danh-muc" className="btn btn-primary">
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <div className="two-col-summary">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {cartItems.map((item) => {
                const liveStock = getItemLiveStock(item);
                const livePrice = getItemLivePrice(item);
                const isBusy = busySku === item.sku;
                const isConfirmingDelete = confirmRemoveSku === item.sku;
                const inputVal =
                  item.sku in qtyDrafts ? qtyDrafts[item.sku] : String(item.quantity);
                const isOutOfStock = liveStock <= 0;
                const isOverStock = liveStock > 0 && item.quantity > liveStock;

                return (
                  <div key={item.sku} className="surface-card cart-item-card">
                    <Link to={`/san-pham/${item.productId}`}>
                      <img
                        src={item.image}
                        alt={item.name}
                        className="cart-item-thumb"
                      />
                    </Link>

                    <div className="cart-item-body">
                      <div className="cart-item-top">
                        <Link to={`/san-pham/${item.productId}`} className="cart-item-name">
                          {item.name}
                        </Link>
                        <strong className="cart-item-line-total">
                          {formatVND(livePrice * item.quantity)}
                        </strong>
                      </div>

                      <p className="cart-item-meta">
                        {item.sku} · {item.color} / {item.size}
                      </p>
                      <p className="cart-item-meta">
                        Đơn giá: {formatVND(livePrice)} × {item.quantity}
                      </p>
                      <p
                        className={`detail-stock ${
                          isOutOfStock || isOverStock ? 'detail-stock--out' : ''
                        }`}
                      >
                        {isOutOfStock
                          ? 'Hết hàng · Vui lòng xóa sản phẩm này khỏi giỏ'
                          : isOverStock
                          ? `Chỉ còn ${liveStock} chiếc trong kho · Vui lòng giảm số lượng`
                          : `Tồn kho khả dụng: ${liveStock} chiếc`}
                      </p>

                      <div className="cart-item-controls">
                        <div className="qty-stepper">
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Giảm số lượng ${item.name}`}
                            disabled={isBusy || item.quantity <= 1}
                            onClick={() => handleStepQty(item, -1)}
                          >
                            <Minus size={16} />
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            className="qty-input"
                            aria-label={`Số lượng ${item.name}`}
                            value={inputVal}
                            disabled={isBusy || isOutOfStock}
                            onChange={(e) => handleDraftChange(item.sku, e.target.value)}
                            onBlur={() => handleCommitDraft(item)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.currentTarget.blur();
                              } else if (e.key === 'Escape') {
                                clearDraft(item.sku);
                                e.currentTarget.blur();
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="qty-btn"
                            aria-label={`Tăng số lượng ${item.name}`}
                            disabled={isBusy || isOutOfStock || item.quantity >= liveStock}
                            onClick={() => handleStepQty(item, 1)}
                          >
                            <Plus size={16} />
                          </button>
                        </div>

                        {isConfirmingDelete ? (
                          <div className="cart-remove-confirm">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleConfirmRemove(item)}
                            >
                              {isBusy ? 'Đang xóa...' : 'Xác nhận xóa'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={isBusy}
                              onClick={() => setConfirmRemoveSku('')}
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            aria-label={`Xóa ${item.name} khỏi giỏ hàng`}
                            disabled={isBusy}
                            onClick={() => setConfirmRemoveSku(item.sku)}
                          >
                            <Trash2 size={16} />
                            <span>Xóa</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <aside className="summary-card">
              <h2 className="summary-card-title">Tóm tắt đơn</h2>

              <form onSubmit={handleApplyVoucher} className="voucher-row">
                <div className="input-icon-wrap" style={{ flex: 1 }}>
                  <Tag size={16} className="input-left-icon" />
                  <input
                    type="text"
                    className="form-input form-input--with-icon"
                    placeholder="Mã giảm giá (VD: HACT50)"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn btn-secondary"
                  disabled={applyingVoucher}
                >
                  {applyingVoucher ? '...' : 'Áp dụng'}
                </button>
              </form>

              {appliedVoucher && (
                <div className="summary-row" style={{ fontSize: '13px' }}>
                  <span style={{ color: '#1b5e20', fontWeight: 600 }}>
                    Mã đang dùng: {appliedVoucher.code}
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
                <span style={{ color: 'var(--color-muted)' }}>
                  Tạm tính ({totalCartCount} sản phẩm)
                </span>
                <strong>{formatVND(subtotal)}</strong>
              </div>
              <div className="summary-row">
                <span style={{ color: 'var(--color-muted)' }}>Giảm giá</span>
                <strong>{discount > 0 ? `-${formatVND(discount)}` : formatVND(0)}</strong>
              </div>
              <div className="summary-row summary-row--total">
                <span>Tổng phải trả</span>
                <span className="summary-total-price">{formatVND(total)}</span>
              </div>

              {hasStockIssue && (
                <p className="detail-stock detail-stock--out" style={{ fontSize: '13px' }}>
                  Vui lòng điều chỉnh hoặc xóa biến thể hết hàng / vượt tồn kho trước khi tiếp tục.
                </p>
              )}

              <button
                type="button"
                className="btn btn-primary btn-full"
                style={{ marginTop: '4px' }}
                disabled={hasStockIssue}
                onClick={handleProceedToConfirm}
              >
                <ClipboardCheck size={18} />
                <span>Xác nhận đơn hàng</span>
              </button>

              <Link to="/danh-muc" className="btn btn-secondary btn-full">
                Tiếp tục mua sắm
              </Link>
            </aside>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
