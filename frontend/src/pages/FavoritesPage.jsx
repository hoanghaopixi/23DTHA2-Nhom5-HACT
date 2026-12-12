import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export default function FavoritesPage() {
  const { products, favorites } = useStore();
  const likedProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <StoreLayout showAnnouncement showSubnav subnavMode="catalog">
      <div className="container" style={{ paddingTop: '20px' }}>
        <Link to="/danh-muc" className="back-nav-link" style={{ marginBottom: '8px' }}>
          <ArrowLeft size={16} />
          <span>Quay lại danh mục</span>
        </Link>
        <div className="catalog-header" style={{ paddingTop: 0 }}>
          <h1 className="catalog-title">Sản phẩm yêu thích</h1>
          <span className="catalog-count">{likedProducts.length} sản phẩm</span>
        </div>

        {likedProducts.length === 0 ? (
          <div className="empty-state-box">
            <Heart size={36} color="var(--color-muted)" />
            <h2 style={{ margin: 0, fontSize: '20px' }}>Chưa có sản phẩm yêu thích</h2>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--color-muted)' }}>
              Bấm biểu tượng trái tim trên sản phẩm để lưu vào danh sách của bạn.
            </p>
            <Link to="/danh-muc" className="btn btn-primary">
              Xem danh mục sản phẩm
            </Link>
          </div>
        ) : (
          <div className="product-grid-4">
            {likedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </StoreLayout>
  );
}
