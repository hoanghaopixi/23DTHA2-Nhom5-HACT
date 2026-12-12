import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, Search, SlidersHorizontal } from 'lucide-react';
import StoreLayout from '../components/StoreLayout';
import ProductCard from '../components/ProductCard';
import {
  FILTER_COLORS,
  FILTER_SIZES,
  PRICE_RANGES,
} from '../utils/format';
import { useStore } from '../context/StoreContext';

const ALL_PRODUCTS_PAGE_SIZE = 20;

// HN5-1100: Thiết kế giao diện danh mục (Figma CH-02 / Tìm kiếm & Lọc sản phẩm)
export default function CatalogPage() {
  const { categories, products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCat = searchParams.get('danhMuc') || 'all';
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');

  // Applied filter states (when user clicks "Áp dụng" or category shortcut)
  const [appliedFilters, setAppliedFilters] = useState({
    category: initialCat,
    price: 'all',
    color: '',
    size: '',
  });
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const paramCat = searchParams.get('danhMuc') || 'all';
    setSelectedCategory(paramCat);
    setAppliedFilters((prev) => ({ ...prev, category: paramCat }));
    setPage(1);
  }, [searchParams]);

  const categoryCounts = useMemo(() => {
    const counts = { all: products.length };
    categories.forEach((c) => {
      if (c.id !== 'all') {
        counts[c.id] = products.filter((p) => p.categoryId === c.id).length;
      }
    });
    return counts;
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const rangeObj = PRICE_RANGES.find((r) => r.id === appliedFilters.price);

    return products.filter((product) => {
      if (appliedFilters.category !== 'all' && product.categoryId !== appliedFilters.category) {
        return false;
      }
      if (q && !product.name.toLowerCase().includes(q) && !product.id.toLowerCase().includes(q)) {
        return false;
      }
      const matchingVariant = product.variants.some((v) => {
        const priceOk =
          !rangeObj || rangeObj.id === 'all'
            ? true
            : v.price >= rangeObj.min && v.price <= rangeObj.max;
        const colorOk = !appliedFilters.color || v.color === appliedFilters.color;
        const sizeOk = !appliedFilters.size || v.size === appliedFilters.size;
        return priceOk && colorOk && sizeOk;
      });
      return matchingVariant;
    });
  }, [products, searchTerm, appliedFilters]);

  const effectivePageSize =
    appliedFilters.category === 'all'
      ? ALL_PRODUCTS_PAGE_SIZE
      : Math.max(1, filteredProducts.length);
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / effectivePageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * effectivePageSize,
    currentPage * effectivePageSize
  );

  const activeFilterCount =
    (appliedFilters.price !== 'all' ? 1 : 0) +
    (appliedFilters.color ? 1 : 0) +
    (appliedFilters.size ? 1 : 0);

  const activeCategoryObj =
    categories.find((c) => c.id === appliedFilters.category) || categories[0];

  const handleApplyFilters = () => {
    setAppliedFilters({
      category: selectedCategory,
      price: selectedPrice,
      color: selectedColor,
      size: selectedSize,
    });
    if (selectedCategory === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ danhMuc: selectedCategory });
    }
    setPage(1);
    setShowFilters(false);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCategory('all');
    setSelectedPrice('all');
    setSelectedColor('');
    setSelectedSize('');
    setAppliedFilters({ category: 'all', price: 'all', color: '', size: '' });
    setSearchParams({});
    setPage(1);
  };

  const handleQuickCategory = (catId) => {
    setSelectedCategory(catId);
    setAppliedFilters((prev) => ({ ...prev, category: catId }));
    if (catId === 'all') {
      setSearchParams({});
    } else {
      setSearchParams({ danhMuc: catId });
    }
    setPage(1);
  };

  return (
    <StoreLayout
      showAnnouncement
      showSubnav
      subnavMode="catalog"
      activeCategory={appliedFilters.category}
      onSelectCategory={handleQuickCategory}
    >
      <div className="container">
        <div className="catalog-header">
          <h1 className="catalog-title">
            {appliedFilters.category === 'all' ? 'Tất cả sản phẩm' : activeCategoryObj.name}
          </h1>
          <span className="catalog-count">{filteredProducts.length} sản phẩm</span>
        </div>

        <div className="catalog-toolbar">
          <div className="search-input-wrap">
            <Search size={18} className="search-input-icon" />
            <input
              type="text"
              className="search-input"
              placeholder="Tìm sản phẩm"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <button
            type="button"
            className={`btn ${showFilters || activeFilterCount > 0 ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShowFilters((v) => !v)}
          >
            <SlidersHorizontal size={18} />
            <span>{activeFilterCount > 0 ? `Bộ lọc (${activeFilterCount})` : 'Bộ lọc'}</span>
          </button>
        </div>

        <div className={`catalog-body ${showFilters ? 'catalog-body--with-filter' : ''}`}>
          {showFilters && (
            <aside className="filter-panel zoom-pop">
            <h2 className="filter-panel-title">Bộ lọc sản phẩm</h2>

            <div className="filter-group">
              <div className="filter-group-label">Danh mục:</div>
              <div className="filter-radio-list">
                {categories.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      className={`filter-radio-item ${active ? 'active' : ''}`}
                      onClick={() => setSelectedCategory(cat.id)}
                    >
                      <span>{active ? '✓ ' : ''}</span>
                      <span>
                        {cat.name} ({categoryCounts[cat.id] ?? cat.count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Khoảng giá:</div>
              <div className="filter-radio-list">
                {PRICE_RANGES.filter((r) => r.id !== 'all').map((range) => {
                  const active = selectedPrice === range.id;
                  return (
                    <button
                      key={range.id}
                      type="button"
                      className={`filter-radio-item ${active ? 'active' : ''}`}
                      onClick={() => setSelectedPrice(active ? 'all' : range.id)}
                    >
                      <span>{active ? '✓ ' : ''}</span>
                      <span>{range.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Màu sắc:</div>
              <div className="filter-chips">
                {FILTER_COLORS.slice(0, 3).map((color) => {
                  const active = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      className={`chip-btn ${active ? 'active' : ''}`}
                      onClick={() => setSelectedColor(active ? '' : color)}
                    >
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-group">
              <div className="filter-group-label">Kích cỡ:</div>
              <div className="filter-chips">
                {FILTER_SIZES.map((sz) => {
                  const active = selectedSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      className={`chip-btn ${active ? 'active' : ''}`}
                      onClick={() => setSelectedSize(active ? '' : sz)}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="filter-actions">
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1 }}
                onClick={handleResetFilters}
              >
                Đặt lại
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={handleApplyFilters}
              >
                Áp dụng
              </button>
            </div>
            </aside>
          )}

          <div>
            {paginatedProducts.length === 0 ? (
              <div className="empty-state-box">
                <h3 style={{ margin: 0, fontSize: '20px' }}>
                  Không tìm thấy sản phẩm phù hợp
                </h3>
                <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '14px' }}>
                  Thử bỏ bớt điều kiện màu sắc, kích cỡ hoặc khoảng giá để xem thêm mẫu đang bán.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleResetFilters}
                >
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <>
                <div className="product-grid-4">
                  {paginatedProducts.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="pagination-row">
                    {currentPage > 1 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                      >
                        ‹ Trang trước
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPage((p) => (p < totalPages ? p + 1 : 1))}
                    >
                      <span>
                        Trang {currentPage} / {totalPages}
                      </span>
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
