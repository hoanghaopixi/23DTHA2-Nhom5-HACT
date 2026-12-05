import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Heart, MessageCircle, Minus, Plus, Ruler, ShoppingBag } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1111: Thiết kế giao diện chi tiết sản phẩm (Figma CH-03 / Chi tiết sản phẩm)
export default function ProductDetailPage() {
  const { id } = useParams();
  const { products, favorites, toggleFavorite, addToCart } = useStore();
  const sizeGuideRef = useRef(null);

  const product = useMemo(
    () => products.find((p) => p.id === id) || products[0],
    [products, id]
  );

  const colors = useMemo(
    () => [...new Set(product.variants.map((v) => v.color))],
    [product]
  );

  const [selectedColor, setSelectedColor] = useState(colors[0]);
  const [selectedSize, setSelectedSize] = useState(product.variants[0]?.size || 'M');
  const [quantity, setQuantity] = useState(1);
  const [addedBanner, setAddedBanner] = useState('');
  const [assistantNotice, setAssistantNotice] = useState(false);

  useEffect(() => {
    const firstVariant = product.variants[0];
    setSelectedColor(firstVariant?.color || '');
    setSelectedSize(firstVariant?.size || '');
    setQuantity(1);
    setAddedBanner('');
  }, [product.id]);

  const sizesForColor = useMemo(
    () => product.variants.filter((v) => v.color === selectedColor),
    [product, selectedColor]
  );

  const currentVariant = useMemo(() => {
    return (
      sizesForColor.find((v) => v.size === selectedSize) ||
      sizesForColor[0] ||
      product.variants[0]
    );
  }, [sizesForColor, selectedSize, product]);

  const isOutOfStock = !currentVariant || currentVariant.stock <= 0;
  const isFav = favorites.includes(product.id);

  const handleSelectColor = (color) => {
    setSelectedColor(color);
    const matching = product.variants.filter((v) => v.color === color);
    if (!matching.some((v) => v.size === selectedSize)) {
      setSelectedSize(matching[0]?.size || '');
    }
    setQuantity(1);
    setAddedBanner('');
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, currentVariant, quantity);
    setAddedBanner(
      `Đã thêm ${quantity} × ${product.name} (${currentVariant.color} / ${currentVariant.size}) vào giỏ hàng.`
    );
  };

  return (
    <StoreLayout showAnnouncement showSubnav={false}>
      <div className="container">
        <nav className="breadcrumb" aria-label="Đường dẫn">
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
                disabled={isOutOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={16} />
              </button>
              <span className="qty-value">{quantity}</span>
              <button
                type="button"
                className="qty-btn"
                aria-label="Tăng số lượng"
                disabled={isOutOfStock || quantity >= (currentVariant?.stock || 1)}
                onClick={() =>
                  setQuantity((q) => Math.min(currentVariant?.stock || 1, q + 1))
                }
              >
                <Plus size={16} />
              </button>
            </div>

            <p className={`detail-stock ${isOutOfStock ? 'detail-stock--out' : ''}`}>
              {isOutOfStock
                ? 'Hết hàng · Biến thể này hiện không còn tồn kho'
                : `Còn hàng · ${currentVariant.stock} chiếc`}
            </p>

            <button
              type="button"
              className="btn btn-primary btn-full"
              disabled={isOutOfStock}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={18} />
              <span>{isOutOfStock ? 'Tạm hết hàng' : 'Thêm vào giỏ'}</span>
            </button>

            {addedBanner && (
              <div className="toast-banner">
                <span>{addedBanner}</span>
                <Link to="/gio-hang" style={{ textDecoration: 'underline', whiteSpace: 'nowrap' }}>
                  Xem giỏ hàng
                </Link>
              </div>
            )}

            <p className="detail-desc">{product.description}</p>

            <button
              type="button"
              className="btn btn-secondary btn-full"
              onClick={() => setAssistantNotice((v) => !v)}
            >
              <MessageCircle size={18} />
              <span>Trợ lý HACT</span>
            </button>

            {assistantNotice && (
              <div className="size-guide-card">
                <p className="size-guide-title">Trợ lý tư vấn HACT AI</p>
                <p className="size-guide-text">
                  Chức năng tích hợp Chatbot AI Gemini sẽ được triển khai ở Sprint 6 (hiện đang ở giao diện Sprint 1).
                </p>
              </div>
            )}

            <p className="detail-sku">Mã SKU: {currentVariant?.sku}</p>

            <div className="size-guide-card" ref={sizeGuideRef}>
              <p className="size-guide-title">Bảng thông số kích cỡ (cm):</p>
              <p className="size-guide-text">{product.sizeGuide}</p>
            </div>
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
