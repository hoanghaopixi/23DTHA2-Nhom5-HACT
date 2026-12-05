import React from 'react';
import { Link } from 'react-router-dom';
import { ClipboardCheck, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1129: Thiết kế giao diện giỏ hàng (Figma MH-01 / Giỏ hàng)
export default function CartPage() {
  const { cartItems, updateCartQty, removeCartItem } = useStore();

  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = 0;
  const total = Math.max(0, subtotal - discount);

  return (
    <StoreLayout showAnnouncement={false} showSubnav={false} showFooter={false} showCartCount>
      <div className="page-narrow">
        <h1 className="page-title-lg">Giỏ hàng</h1>

        {cartItems.length === 0 ? (
          <div className="empty-state-box">
            <ShoppingBag size={36} color="var(--color-muted)" />
            <h2 style={{ margin: 0, fontSize: '20px' }}>Giỏ hàng của bạn đang trống</h2>
            <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
              Hãy chọn mẫu thời trang và biến thể màu sắc, kích cỡ yêu thích để thêm vào giỏ.
            </p>
            <Link to="/danh-muc" className="btn btn-primary">
              Tiếp tục mua sắm
            </Link>
          </div>
        ) : (
          <div className="two-col-summary">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {cartItems.map((item) => (
                <div key={item.sku} className="surface-card cart-item-card">
                  <Link to={`/san-pham/${item.productId}`}>
                    <img
                      src={item.image}
                      alt={item.name}
                      className="cart-item-thumb"
                    />
                  </Link>

                  <div className="cart-item-body">
                    <Link to={`/san-pham/${item.productId}`} className="cart-item-name">
                      {item.name}
                    </Link>
                    <p className="cart-item-meta">
                      {item.sku} · {item.color} / {item.size}
                    </p>
                    <p className="cart-item-meta">
                      {item.quantity} × {formatVND(item.price)}
                    </p>

                    <div className="cart-item-controls">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Giảm số lượng"
                          disabled={item.quantity <= 1}
                          onClick={() => updateCartQty(item.sku, -1)}
                        >
                          <Minus size={16} />
                        </button>
                        <span className="qty-value">{item.quantity}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Tăng số lượng"
                          disabled={item.quantity >= (item.stock || 99)}
                          onClick={() => updateCartQty(item.sku, 1)}
                        >
                          <Plus size={16} />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => removeCartItem(item.sku)}
                      >
                        <Trash2 size={16} />
                        <span>Xóa</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="summary-card">
              <h2 className="summary-card-title">Tóm tắt đơn</h2>

              <div className="summary-row">
                <span style={{ color: 'var(--color-muted)' }}>Tạm tính</span>
                <strong>{formatVND(subtotal)}</strong>
              </div>
              <div className="summary-row">
                <span style={{ color: 'var(--color-muted)' }}>Giảm giá</span>
                <strong>{formatVND(discount)}</strong>
              </div>
              <div className="summary-row summary-row--total">
                <span>Tổng phải trả</span>
                <span className="summary-total-price">{formatVND(total)}</span>
              </div>

              <Link to="/don-mua/HACT-1024" className="btn btn-primary btn-full" style={{ marginTop: '4px' }}>
                <ClipboardCheck size={18} />
                <span>Kiểm tra đơn hàng</span>
              </Link>
            </aside>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
