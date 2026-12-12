import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

// HN5-1098 & HN5-1099: Trang chủ cửa hàng HACT với 12 sản phẩm nổi bật đa dạng ảnh
const FEATURED_SHOWCASE_IDS = [
  'SM01', 'AT01', 'QU01', 'VA01',
  'SM02', 'AT02', 'QU02', 'VA02',
  'SM03', 'AT03', 'QU03', 'VA03',
];

export default function HomePage() {
  const { products } = useStore();
  const featuredProducts = [
    ...FEATURED_SHOWCASE_IDS.map((id) => products.find((p) => p.id === id)).filter(Boolean),
    ...products.filter((p) => !FEATURED_SHOWCASE_IDS.includes(p.id)),
  ].slice(0, 12);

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
              <span>Xem tất cả ({products.length})</span>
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
    </StoreLayout>
  );
}
