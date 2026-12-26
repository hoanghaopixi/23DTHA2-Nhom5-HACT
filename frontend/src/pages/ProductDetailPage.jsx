import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, MessageCircle, Minus, Plus, Ruler, ShoppingBag } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import ProductChatSection from '../components/chatbot/ProductChatSection';
import { MOCK_FALLBACK_PRODUCTS } from '../data/chatbotMockData';
import { formatVND } from '../utils/format';
import { useStore } from '../context/StoreContext';
import { useChatbot } from '../context/ChatbotContext';

// HN5-1111: Thiết kế giao diện chi tiết sản phẩm (Figma CH-03 / Chi tiết sản phẩm)
export default function ProductDetailPage() {
  const { id } = useParams();
  const {
    products,
    cartItems,
    loading,
    apiError,
    favorites,
    toggleFavorite,
    addToCart,
    setChatOpen,
  } = useStore();
  const { setActiveProductContext } = useChatbot();
  const sizeGuideRef = useRef(null);
  const productChatRef = useRef(null);

  const usingMockProduct = !loading && products.length === 0 && Boolean(apiError);

  const product = useMemo(() => {
    if (products.length > 0) {
      return products.find((p) => p.id === id) || products[0] || null;
    }
    if (usingMockProduct) {
      return (
        MOCK_FALLBACK_PRODUCTS.find((p) => p.id === id) || MOCK_FALLBACK_PRODUCTS[0]
      );
    }
    return null;
  }, [products, id, usingMockProduct]);

  const colors = useMemo(
    () => (product ? [...new Set(product.variants.map((v) => v.color))] : []),
    [product]
  );

  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [addedBanner, setAddedBanner] = useState('');
  const [cartError, setCartError] = useState('');

  useEffect(() => {
    if (!product) return;
    const firstVariant = product.variants[0];
    setSelectedColor(firstVariant?.color || '');
    setSelectedSize(firstVariant?.size || '');
    setQuantity(1);
    setAddedBanner('');
    setCartError('');
  }, [product?.id]);

  const sizesForColor = useMemo(
    () => (product ? product.variants.filter((v) => v.color === selectedColor) : []),
    [product, selectedColor]
  );

  const currentVariant = useMemo(() => {
    if (!product) return null;
    return (
      sizesForColor.find((v) => v.size === selectedSize) ||
      sizesForColor[0] ||
      product.variants[0] ||
      null
    );
  }, [sizesForColor, selectedSize, product]);

  // HN5-1214: Đồng bộ sản phẩm và biến thể đang xem sang ngữ cảnh Trợ lý HACT
  useEffect(() => {
    if (product) {
      setActiveProductContext(product, currentVariant);
    }
  }, [product, currentVariant, setActiveProductContext]);

  const handleApplyRecommendedSize = (sizeValue) => {
    if (!product || !sizeValue) return;
    setAddedBanner('');
    setCartError('');
    const matchInColor = product.variants.find(
      (v) => v.color === selectedColor && v.size === sizeValue
    );
    if (matchInColor) {
      setSelectedSize(sizeValue);
      setQuantity(1);
      return;
    }
    const matchAnyColor = product.variants.find((v) => v.size === sizeValue);
    if (matchAnyColor) {
      setSelectedColor(matchAnyColor.color);
      setSelectedSize(matchAnyColor.size);
      setQuantity(1);
    }
  };

  if (!product) {
    return (
      <StoreLayout showAnnouncement showSubnav={false}>
        <div className="container" style={{ paddingTop: '48px' }}>
          <div className="empty-state-box">
            <h2 style={{ margin: 0 }}>{loading ? 'Đang tải sản phẩm từ MySQL...' : 'Không tìm thấy sản phẩm'}</h2>
            <Link to="/danh-muc" className="btn btn-primary">Xem danh mục sản phẩm</Link>
          </div>
        </div>
      </StoreLayout>
    );
  }

  const isOutOfStock = !currentVariant || currentVariant.stock <= 0;
  const isFav = favorites.includes(product.id);
  const existingInCart = currentVariant
    ? cartItems.find((item) => item.sku === currentVariant.sku)
    : null;
  const inCartQty = existingInCart ? existingInCart.quantity : 0;
  const maxAddable = currentVariant
    ? Math.max(0, Number(currentVariant.stock || 0) - inCartQty)
    : 0;

  const handleSelectColor = (color) => {
    setSelectedColor(color);
    const matching = product.variants.filter((v) => v.color === color);
    if (!matching.some((v) => v.size === selectedSize)) {
      setSelectedSize(matching[0]?.size || '');
    }
    setQuantity(1);
    setAddedBanner('');
    setCartError('');
  };

  // HN5-1057 & HN5-1130: Thêm sản phẩm vào giỏ hàng & kết nối API POST /api/gio-hang
  const handleAddToCart = async () => {
    if (isOutOfStock || adding) return;
    setAddedBanner('');
    setCartError('');
    setAdding(true);
    try {
      const res = await addToCart(product, currentVariant, quantity);
      if (!res.ok) {
        setCartError(res.message);
        return;
      }
      setAddedBanner(
        `Đã thêm ${res.quantityAdded} × ${product.name} (${currentVariant.color} / ${currentVariant.size}) vào giỏ hàng (tổng ${res.totalInCart} chiếc trong giỏ).`
      );
      setQuantity(1);
    } finally {
      setAdding(false);
    }
  };

  return (
    <StoreLayout showAnnouncement showSubnav={false}>
      <div className="container">
        {usingMockProduct && (
          <div className="chatbot-mock-banner" style={{ marginTop: '16px' }}>
            <strong>Chế độ xem trước Frontend (Dữ liệu giả lập):</strong> Backend chưa kết nối (port 8081), đang hiển thị sản phẩm mẫu <strong>{product.id}</strong> để bạn kiểm thử đầy đủ giao diện Chat sản phẩm, Tìm kích cỡ, Chuyển nhân viên và Thông báo chatbot tạm dừng.
          </div>
        )}
        <div style={{ paddingTop: '18px' }}>
          <Link to="/danh-muc" className="back-nav-link">
            <ArrowLeft size={16} />
            <span>Quay lại danh mục</span>
          </Link>
        </div>
        <nav className="breadcrumb" style={{ paddingTop: '8px' }} aria-label="Đường dẫn">
          <Link to="/">Cửa hàng</Link>
          <span>/</span>
          <Link to={`/danh-muc?danhMuc=${product.categoryId}`}>{product.categoryName}</Link>
          <span>/</span>
          <span style={{ color: 'var(--color-text)' }}>{product.name}</span>
        </nav>

        <div className="detail-grid">
          <div className="detail-gallery">
            <div className="detail-main-image">
              <img
                src={currentVariant?.image || product.image}
                alt={`${product.name} - ${selectedColor}`}
              />
            </div>

            <div className="detail-thumbs">
              {colors.map((color) => {
                const thumbImg = product.colorImages?.[color] || product.image;
                return (
                  <button
                    key={color}
                    type="button"
                    className={`detail-thumb-btn ${selectedColor === color ? 'active' : ''}`}
                    onClick={() => handleSelectColor(color)}
                    aria-label={`Xem màu ${color}`}
                  >
                    <img src={thumbImg} alt={`${product.name} màu ${color}`} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="detail-info">
            <div className="detail-title-row">
              <h1 className="detail-title">{product.name}</h1>
              <button
                type="button"
                className={`detail-heart-btn ${isFav ? 'active' : ''}`}
                aria-label="Lưu sản phẩm yêu thích"
                onClick={() => toggleFavorite(product.id)}
              >
                <Heart size={20} fill={isFav ? 'currentColor' : 'none'} />
              </button>
            </div>

            <p className="detail-price">{formatVND(currentVariant?.price)}</p>

            <div>
              <p className="detail-option-label">Màu: {selectedColor}</p>
              <div className="filter-chips">
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`chip-btn ${selectedColor === color ? 'active' : ''}`}
                    onClick={() => handleSelectColor(color)}
                  >
                    {color}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="detail-option-label">Kích cỡ</p>
              <div className="filter-chips">
                {sizesForColor.map((variant) => {
                  const active = currentVariant?.sku === variant.sku;
                  const out = variant.stock <= 0;
                  return (
                    <button
                      key={variant.sku}
                      type="button"
                      className={`chip-btn ${active ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedSize(variant.size);
                        setQuantity(1);
                        setAddedBanner('');
                        setCartError('');
                      }}
                    >
                      {out ? `${variant.size} · Hết` : variant.size}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="chip-btn"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  onClick={() =>
                    sizeGuideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                >
                  <Ruler size={15} />
                  <span>Bảng kích cỡ</span>
                </button>
              </div>
            </div>

            <div className="qty-stepper">
              <button
                type="button"
                className="qty-btn"
                aria-label="Giảm số lượng"
                disabled={isOutOfStock || adding || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={16} />
              </button>
              <span className="qty-value">{quantity}</span>
              <button
                type="button"
                className="qty-btn"
                aria-label="Tăng số lượng"
                disabled={isOutOfStock || adding || quantity >= Math.max(1, maxAddable)}
                onClick={() =>
                  setQuantity((q) => Math.min(Math.max(1, maxAddable), q + 1))
                }
              >
                <Plus size={16} />
              </button>
            </div>

            <p className={`detail-stock ${isOutOfStock ? 'detail-stock--out' : ''}`}>
              {isOutOfStock
                ? 'Hết hàng · Biến thể này hiện không còn tồn kho'
                : inCartQty > 0
                ? `Còn hàng · ${currentVariant.stock} chiếc (đã có ${inCartQty} trong giỏ)`
                : `Còn hàng · ${currentVariant.stock} chiếc`}
            </p>

            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={isOutOfStock || adding || maxAddable <= 0}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={18} />
              <span>
                {isOutOfStock
                  ? 'Tạm hết hàng'
                  : adding
                  ? 'Đang thêm vào giỏ...'
                  : maxAddable <= 0
                  ? 'Đã đạt tối đa tồn kho trong giỏ'
                  : 'Thêm vào giỏ'}
              </span>
            </button>

            {cartError && (
              <div className="toast-banner" role="alert">
                <span>{cartError}</span>
              </div>
            )}

            {addedBanner && (
              <div className="notice-success-bar" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span>{addedBanner}</span>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <Link to="/gio-hang" style={{ textDecoration: 'underline', color: 'var(--color-primary)' }}>
                    Xem giỏ hàng
                  </Link>
                  <Link to="/xac-nhan-don-hang" style={{ textDecoration: 'underline', color: 'var(--color-text)' }}>
                    Xác nhận đơn ngay →
                  </Link>
                </div>
              </div>
            )}

            <p className="detail-desc">{product.description}</p>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => {
                if (productChatRef.current) {
                  productChatRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                  setChatOpen(true);
                }
              }}
            >
              <MessageCircle size={18} />
              <span>Trợ lý HACT</span>
            </button>

            <p className="detail-sku">Mã SKU: {currentVariant?.sku}</p>

            <div className="size-guide-card" ref={sizeGuideRef}>
              <p className="size-guide-title">Bảng thông số kích cỡ (cm):</p>
              <p className="size-guide-text">{product.sizeGuide}</p>
            </div>
          </div>
        </div>

        {/* HN5-1214, HN5-1090, HN5-1091, HN5-1203, HN5-1218: Khung chat tư vấn trên trang sản phẩm */}
        <ProductChatSection
          sectionRef={productChatRef}
          product={product}
          currentVariant={currentVariant}
          onApplyRecommendedSize={handleApplyRecommendedSize}
        />
      </div>
    </StoreLayout>
  );
}
