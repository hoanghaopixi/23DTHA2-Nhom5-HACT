import React from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { formatVND } from '../data/mockData';
import { useStore } from '../context/StoreContext';

export default function ProductCard({ product }) {
  const { favorites, toggleFavorite } = useStore();
  const isFav = favorites.includes(product.id);

  const uniqueColors = [...new Set(product.variants.map((v) => v.color))];
  const minPrice = Math.min(...product.variants.map((v) => v.price));

  return (
    <article className="product-card">
      <div className="product-card-media">
        <Link to={`/san-pham/${product.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>
        <button
          type="button"
          className={`product-heart-btn ${isFav ? 'active' : ''}`}
          aria-label={isFav ? 'Bỏ yêu thích' : 'Lưu yêu thích'}
          onClick={() => toggleFavorite(product.id)}
        >
          <Heart size={18} fill={isFav ? 'currentColor' : 'none'} />
        </button>
      </div>

      <Link to={`/san-pham/${product.id}`} className="product-card-info">
        <h3 className="product-card-title">{product.name}</h3>
        <p className="product-card-price">{formatVND(minPrice)}</p>
        <p className="product-card-colors">{uniqueColors.join(' · ')}</p>
      </Link>
    </article>
  );
}
