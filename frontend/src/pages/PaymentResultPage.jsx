import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../utils/format';
import {
  apiGetOrderPayment,
  apiSandboxPayment,
  fetchOrderByCode,
  mapApiOrderToUi,
} from '../services/api';
import {
  formatMissingEndpointNotice,
  getPaymentMethodLabel,
  getPaymentStatusStyle,
} from '../utils/orderHelpers';
import { useStore } from '../context/StoreContext';

function normalizePaymentOutcome(raw) {
  if (!raw) return '';
  const upper = String(raw).trim().toUpperCase();
  if (['THANH_CONG', 'DA_THANH_TOAN', 'SUCCESS', 'THANH-CONG'].includes(upper)) {
    return 'THANH_CONG';
  }
  if (['THAT_BAI', 'FAILED', 'ERROR', 'THAT-BAI'].includes(upper)) {
    return 'THAT_BAI';
  }
  if (['CHO_XU_LY', 'CHUA_THANH_TOAN', 'PENDING', 'CHO-XU-LY'].includes(upper)) {
    return 'CHO_XU_LY';
  }
  return '';
}

// HN5-1175: Tạo màn hình kết quả thanh toán (Payment Sandbox)
export default function PaymentResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { orders, refreshStoreData } = useStore();

  const navState = location.state || {};
  const queryOrderCode = searchParams.get('maDon') || navState.maDon || '';
  const queryStatus = normalizePaymentOutcome(
    searchParams.get('trangThai') || searchParams.get('ketQua') || navState.trangThai || ''
  );
  const queryTxCode = searchParams.get('maGiaoDich') || navState.maGiaoDich || '';
  const queryMethod = searchParams.get('phuongThuc') || navState.phuongThuc || '';
  const queryReason = searchParams.get('lyDo') || navState.lyDo || '';

  const [orderData, setOrderData] = useState(navState.orderSnapshot || null);
  const [loadingOrder, setLoadingOrder] = useState(Boolean(queryOrderCode));
  const [lookupCode, setLookupCode] = useState(queryOrderCode);
  const [statusOverride, setStatusOverride] = useState(queryStatus);
  const [txCodeOverride, setTxCodeOverride] = useState(queryTxCode);
  const [methodOverride, setMethodOverride] = useState(queryMethod);
  const [reasonOverride, setReasonOverride] = useState(queryReason);
  const [retrying, setRetrying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  useEffect(() => {
    setStatusOverride(queryStatus);
    setTxCodeOverride(queryTxCode);
    setMethodOverride(queryMethod);
    setReasonOverride(queryReason);
    setLookupCode(queryOrderCode);
  }, [queryOrderCode, queryStatus, queryTxCode, queryMethod, queryReason]);

  useEffect(() => {
    if (!queryOrderCode) {
      setLoadingOrder(false);
      return;
    }

    let cancelled = false;
    setLoadingOrder(true);
    setErrorMsg('');

    fetchOrderByCode(queryOrderCode)
      .then((raw) => {
        if (cancelled) return;
        const mapped = mapApiOrderToUi(raw);
        setOrderData(mapped);
        if (!queryStatus) {
          setStatusOverride(normalizePaymentOutcome(mapped.rawPaymentStatus));
        }
      })
      .catch((err) => {
        if (cancelled) return;
        const fromContext = orders.find((o) => o.code === queryOrderCode);
        if (fromContext) {
          setOrderData(fromContext);
          if (!queryStatus) {
            setStatusOverride(normalizePaymentOutcome(fromContext.rawPaymentStatus));
          }
        } else if (!navState.orderSnapshot) {
          setOrderData(null);
          setErrorMsg(
            err.status === 404
              ? `Không tìm thấy đơn hàng ${queryOrderCode} trong hệ thống.`
              : err.message
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingOrder(false);
      });

    apiGetOrderPayment(queryOrderCode)
      .then((payInfo) => {
        if (cancelled || !payInfo) return;
        if (!queryTxCode && payInfo.magiaodich) setTxCodeOverride(payInfo.magiaodich);
        if (!queryMethod && payInfo.phuongthuc) setMethodOverride(payInfo.phuongthuc);
        if (!queryStatus && payInfo.trangthai) {
          const norm = normalizePaymentOutcome(payInfo.trangthai);
          if (norm) setStatusOverride(norm);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [queryOrderCode]);

  const effectiveOutcome =
    statusOverride ||
    normalizePaymentOutcome(orderData?.rawPaymentStatus) ||
    '';

  const displayAmount =
    Number(searchParams.get('soTien')) ||
    Number(navState.soTien) ||
    Number(orderData?.total || 0);

  const handleLookup = (e) => {
    e.preventDefault();
    const trimmed = lookupCode.trim();
    if (!trimmed) {
      setErrorMsg('Vui lòng nhập mã đơn hàng cần tra cứu kết quả thanh toán.');
      return;
    }
    setErrorMsg('');
    setNoticeMsg('');
    setSearchParams({ maDon: trimmed });
  };

  const effectiveMethod = methodOverride || queryMethod;

  const handleRetrySandboxPayment = async () => {
    if (!queryOrderCode) {
      navigate('/xac-nhan-don-hang');
      return;
    }
    setErrorMsg('');
    setNoticeMsg('');
    setRetrying(true);
    try {
      const res = await apiSandboxPayment({
        madon: queryOrderCode,
        phuongthuc: effectiveMethod && effectiveMethod !== 'COD' ? effectiveMethod : 'SANDBOX_CHUYEN_KHOAN',
        sotien: displayAmount,
      });
      const nextStatus = normalizePaymentOutcome(
        res.trangthai || res.trangthaithanhtoan || 'THANH_CONG'
      );
      setStatusOverride(nextStatus);
      if (res.magiaodich) setTxCodeOverride(res.magiaodich);
      if (res.message) setNoticeMsg(res.message);
      await refreshStoreData();
    } catch (err) {
      setErrorMsg(formatMissingEndpointNotice('POST /api/thanh-toan/sandbox', err));
    } finally {
      setRetrying(false);
    }
  };

  const renderStatusMeta = () => {
    if (effectiveOutcome === 'THANH_CONG') {
      return {
        icon: <CheckCircle2 size={40} color="#1b5e20" />,
        badgeBg: '#eef6ef',
        title: 'Thanh toán thành công',
        subtitle:
          'Giao dịch thanh toán đã được ghi nhận. Đơn hàng của bạn đang được HACT kiểm tra và chuẩn bị giao.',
        pillLabel: 'Đã thanh toán',
        pillKey: 'DA_THANH_TOAN',
      };
    }
    if (effectiveOutcome === 'THAT_BAI') {
      return {
        icon: <XCircle size={40} color="var(--color-primary)" />,
        badgeBg: 'var(--color-selected)',
        title: 'Thanh toán không thành công',
        subtitle:
          reasonOverride ||
          'Giao dịch thanh toán Sandbox bị từ chối hoặc chưa hoàn tất. Bạn có thể thử thanh toán lại.',
        pillLabel: 'Thất bại',
        pillKey: 'THAT_BAI',
      };
    }
    return {
      icon: <Clock size={40} color="#8d6e00" />,
      badgeBg: '#fff8e1',
      title:
        effectiveMethod === 'COD'
          ? 'Đặt hàng thành công (Thanh toán COD)'
          : 'Đang chờ xác nhận thanh toán',
      subtitle:
        effectiveMethod === 'COD'
          ? 'Đơn hàng đã được ghi nhận. Bạn sẽ thanh toán trực tiếp khi nhận hàng.'
          : 'Đơn hàng hiện ở trạng thái chưa thanh toán hoặc đang chờ cổng Sandbox phản hồi.',
      pillLabel: 'Chưa thanh toán',
      pillKey: 'CHUA_THANH_TOAN',
    };
  };

  const meta = renderStatusMeta();

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false} showCartCount>
      <div className="orders-page-bg">
        <div className="orders-center-wrap">
          <Link to="/" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Quay lại cửa hàng</span>
          </Link>

          <p className="eyebrow-crimson">THANH TOÁN SANDBOX / KẾT QUẢ GIAO DỊCH</p>
          <h1 className="page-title-lg" style={{ marginBottom: '4px' }}>
            Kết quả thanh toán
          </h1>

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

          {noticeMsg && <div className="notice-success-bar">{noticeMsg}</div>}

          {!queryOrderCode && !effectiveOutcome ? (
            <div className="white-card">
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
                Tra cứu trạng thái thanh toán đơn hàng
              </h2>
              <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                Nhập mã đơn hàng (VD: HACT-1024) để xem kết quả thanh toán thực tế từ hệ thống HACT.
              </p>

              <form onSubmit={handleLookup} className="voucher-row" style={{ marginTop: '4px' }}>
                <div className="input-icon-wrap" style={{ flex: 1 }}>
                  <Search size={16} className="input-left-icon" />
                  <input
                    type="text"
                    className="form-input form-input--with-icon"
                    placeholder="Nhập mã đơn hàng..."
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Tra cứu
                </button>
              </form>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '4px' }}>
                <Link to="/don-mua" className="btn btn-secondary">
                  <Package size={16} />
                  <span>Xem đơn mua của tôi</span>
                </Link>
                <Link to="/gio-hang" className="btn btn-secondary">
                  <ShoppingBag size={16} />
                  <span>Về giỏ hàng</span>
                </Link>
              </div>
            </div>
          ) : loadingOrder ? (
            <div className="white-card" style={{ alignItems: 'center', padding: '40px 24px' }}>
              <p style={{ margin: 0, color: 'var(--color-muted)' }}>
                Đang tải kết quả thanh toán cho đơn {queryOrderCode}...
              </p>
            </div>
          ) : (
            <div className="white-card" style={{ gap: '20px' }}>
              {/* Status Hero */}
              <div className="payment-result-hero">
                <div
                  className="payment-result-icon"
                  style={{ backgroundColor: meta.badgeBg }}
                >
                  {meta.icon}
                </div>
                <h2 style={{ margin: 0, fontSize: '24px', fontWeight: 700, textAlign: 'center' }}>
                  {meta.title}
                </h2>
                <p
                  style={{
                    margin: 0,
                    color: 'var(--color-muted)',
                    fontSize: '14px',
                    textAlign: 'center',
                    maxWidth: '520px',
                  }}
                >
                  {meta.subtitle}
                </p>
                <span className="status-pill" style={getPaymentStatusStyle(meta.pillKey)}>
                  {meta.pillLabel}
                </span>
              </div>

              {/* Thông tin giao dịch */}
              <div className="surface-card" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {queryOrderCode && (
                  <div className="kv-row">
                    <span className="kv-key">Mã đơn hàng</span>
                    <span className="kv-val">{queryOrderCode}</span>
                  </div>
                )}
                {txCodeOverride && (
                  <div className="kv-row">
                    <span className="kv-key">Mã giao dịch</span>
                    <span className="kv-val">{txCodeOverride}</span>
                  </div>
                )}
                {(methodOverride || queryMethod) && (
                  <div className="kv-row">
                    <span className="kv-key">Phương thức thanh toán</span>
                    <span className="kv-val">{getPaymentMethodLabel(methodOverride || queryMethod)}</span>
                  </div>
                )}
                {orderData?.date && (
                  <div className="kv-row">
                    <span className="kv-key">Thời điểm đặt đơn</span>
                    <span className="kv-val">
                      {orderData.time} · {orderData.date}
                    </span>
                  </div>
                )}
                {orderData?.status && (
                  <div className="kv-row">
                    <span className="kv-key">Trạng thái đơn hàng</span>
                    <span className="kv-val">{orderData.status}</span>
                  </div>
                )}
                {orderData?.customerName && (
                  <div className="kv-row">
                    <span className="kv-key">Người nhận</span>
                    <span className="kv-val">
                      {orderData.customerName}
                      {orderData.phone ? ` · ${orderData.phone}` : ''}
                    </span>
                  </div>
                )}
                {orderData?.address && (
                  <div className="kv-row">
                    <span className="kv-key">Địa chỉ giao hàng</span>
                    <span className="kv-val" style={{ textAlign: 'right' }}>
                      {orderData.address}
                    </span>
                  </div>
                )}
                <div
                  className="kv-row"
                  style={{
                    paddingTop: '10px',
                    borderTop: '1px solid var(--color-border)',
                    fontSize: '16px',
                  }}
                >
                  <span style={{ fontWeight: 700 }}>Tổng thanh toán</span>
                  <span className="summary-total-price">{formatVND(displayAmount)}</span>
                </div>
              </div>

              {/* Sản phẩm trong đơn nếu có */}
              {orderData?.items && orderData.items.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700 }}>
                    Chi tiết sản phẩm ({orderData.items.length})
                  </h3>
                  {orderData.items.map((item) => (
                    <div
                      key={item.sku}
                      className="surface-card"
                      style={{
                        padding: '12px 14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '14px' }}>{item.name}</strong>
                        <p className="cart-item-meta" style={{ fontSize: '13px' }}>
                          {item.sku} · {item.color} / {item.size} · SL: {item.quantity}
                        </p>
                      </div>
                      <strong>
                        {formatVND(item.lineTotal ?? item.unitPrice * item.quantity)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}

              {/* Hành động tiếp theo */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {effectiveOutcome === 'THAT_BAI' ? (
                  <>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={retrying}
                      onClick={handleRetrySandboxPayment}
                    >
                      <RefreshCw size={16} />
                      <span>{retrying ? 'Đang thử lại...' : 'Thử thanh toán lại'}</span>
                    </button>
                    <Link to="/gio-hang" className="btn btn-secondary" style={{ flex: 1 }}>
                      Quay lại giỏ hàng
                    </Link>
                  </>
                ) : (
                  <>
                    {queryOrderCode && (
                      <Link
                        to={`/don-mua/${encodeURIComponent(queryOrderCode)}`}
                        className="btn btn-primary"
                        style={{ flex: 1 }}
                      >
                        <Package size={16} />
                        <span>Xem chi tiết &amp; theo dõi đơn</span>
                      </Link>
                    )}
                    <Link to="/don-mua" className="btn btn-secondary" style={{ flex: 1 }}>
                      Lịch sử đơn mua
                    </Link>
                    <Link to="/danh-muc" className="btn btn-secondary" style={{ flex: 1 }}>
                      Tiếp tục mua sắm
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </StoreLayout>
  );
}
