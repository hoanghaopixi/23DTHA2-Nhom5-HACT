import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

export default function HomePage() {
  const { products } = useStore();
  const featuredProducts = products.filter((product) => product.featured && product.status === 'Đang bán').slice(0, 12);

  return (
    <StoreLayout showAnnouncement showSubnav subnavMode="home" activeCategory="">
      <section className="hero-section">
        <div className="container">
          <div className="hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">
                Sơ mi cho
                <br />
                ngày đi làm
              </h1>
              <p className="hero-subtitle">
                Khám phá những thiết kế sơ mi phom suông, chất vải nhẹ cho ngày làm việc.
              </p>
              <Link to="/danh-muc?danhMuc=ao-so-mi" className="btn btn-primary">
                <ArrowRight size={18} />
                <span>Khám phá bộ sưu tập</span>
              </Link>
            </div>

            <div className="hero-media">
              <img
                src="/images/hero-somi.png"
                alt="Bộ sưu tập sơ mi cho ngày đi làm HACT"
              />
            </div>
          </div>
        </div>
      </section>

      {featuredProducts.length > 0 && (
        <section className="home-section">
          <div className="container">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                marginBottom: '20px',
                flexWrap: 'wrap',
              }}
            >
              <h2 className="section-heading" style={{ margin: 0 }}>
                Sản phẩm nổi bật
              </h2>
              <Link to="/danh-muc" className="btn btn-secondary btn-sm">
                <span>Xem tất cả sản phẩm</span>
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="product-grid-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}
    </StoreLayout>
  );
}
