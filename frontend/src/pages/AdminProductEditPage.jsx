import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatVND } from '../utils/format';
import { apiAdminDeleteProduct, apiAdminUpdateProduct } from '../services/api';
import { useStore } from '../context/StoreContext';

const PREVIEW_IMAGES = [
  '/images/ao-somi-poplin-hong.png',
  '/images/ao-somi-poplin-trang.png',
  '/images/ao-somi-linen-be.jpg',
  '/images/ao-somi-soc-nho.jpg',
  '/images/ao-somi-co-dung.jpg',
  '/images/ao-thun-cotton-thanchi.png',
  '/images/ao-thun-co-tron-trang.jpg',
  '/images/ao-thun-gan-min-be.jpg',
  '/images/ao-thun-soc-ngang.jpg',
  '/images/ao-thun-co-thuyen-den.jpg',
  '/images/quan-ly-suong-den.png',
  '/images/quan-ong-dung-xam.jpg',
  '/images/quan-ong-rong-kem.jpg',
  '/images/quan-linen-be.jpg',
  '/images/quan-jeans-nhe-xanh.jpg',
  '/images/vay-chu-a-den.png',
  '/images/vay-xep-ly-be.jpg',
  '/images/vay-lua-mo-champagne.jpg',
  '/images/vay-but-chi-xam.jpg',
  '/images/vay-ke-o-cong-so.jpg',
];

export default function AdminProductEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, rawCategories, loading, refreshStoreData } = useStore();

  const sourceProduct = useMemo(
    () => products.find((p) => p.id === id) || products[0] || null,
    [products, id]
  );

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState('Đang bán');
  const [material, setMaterial] = useState('');
  const [variants, setVariants] = useState([]);
  const [selectedSku, setSelectedSku] = useState('');
  const [editingSku, setEditingSku] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!sourceProduct) return;
    setName(sourceProduct.name);
    const dm = rawCategories.find((c) => c.tendanhmuc === sourceProduct.categoryName);
    setCategoryId(dm ? String(dm.madanhmuc) : '1');
    setStatus(sourceProduct.status);
    setMaterial(sourceProduct.material);
    setVariants(sourceProduct.variants);
    setSelectedSku(sourceProduct.variants[sourceProduct.variants.length - 1]?.sku || '');
    setEditingSku(null);
    setErrorMsg('');
  }, [sourceProduct, rawCategories]);

  if (!sourceProduct) {
    return (
      <AdminLayout activeMenu="products" breadcrumb="HACT.  /  Vận hành cửa hàng">
        <div className="empty-state-box">
          <h2 style={{ margin: 0 }}>
            {loading ? 'Đang tải dữ liệu sản phẩm...' : 'Không tìm thấy sản phẩm'}
          </h2>
          <Link to="/quan-tri/san-pham" className="btn btn-primary">
            Quay lại danh sách
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const activeVariant =
    variants.find((v) => v.sku === selectedSku) || variants[0] || null;

  const handleSave = async () => {
    const hasInvalidPrice = variants.some(
      (v) => Number(v.price) < 0 || Number.isNaN(Number(v.price))
    );
    if (hasInvalidPrice) {
      setErrorMsg('Không chấp nhận giá bán âm.');
      return;
    }
    try {
      setSaving(true);
      setErrorMsg('');
      await apiAdminUpdateProduct(sourceProduct.id, {
        tensanpham: name,
        madanhmuc: Number(categoryId),
        trangthai: status,
        chatlieu: material,
        variants,
      });
      await refreshStoreData();
      navigate(`/san-pham/${sourceProduct.id}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Xác nhận xóa hoặc ngừng bán mẫu "${name}"?`)) return;
    try {
      await apiAdminDeleteProduct(sourceProduct.id);
      await refreshStoreData();
      navigate('/quan-tri/san-pham');
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleCyclePreviewImage = () => {
    if (!activeVariant) return;
    const currentIdx = PREVIEW_IMAGES.indexOf(activeVariant.image);
    const nextImg = PREVIEW_IMAGES[(currentIdx + 1) % PREVIEW_IMAGES.length];
    setVariants((prev) =>
      prev.map((v) => (v.sku === activeVariant.sku ? { ...v, image: nextImg } : v))
    );
  };

  const handleStartEditVariant = (variant) => {
    setSelectedSku(variant.sku);
    setEditingSku(variant.sku);
    setEditPrice(String(variant.price));
    setErrorMsg('');
  };

  const handleConfirmVariantPrice = (sku) => {
    const parsed = Number(editPrice);
    if (Number.isNaN(parsed) || parsed < 0) {
      setErrorMsg('Giá bán biến thể không được âm.');
      return;
    }
    setVariants((prev) =>
      prev.map((v) => (v.sku === sku ? { ...v, price: parsed } : v))
    );
    setEditingSku(null);
    setErrorMsg('');
  };

  const handleDeleteVariant = (sku) => {
    if (variants.length <= 1) {
      setErrorMsg('Sản phẩm cần giữ ít nhất 1 biến thể (SKU).');
      return;
    }
    const next = variants.filter((v) => v.sku !== sku);
    setVariants(next);
    if (selectedSku === sku) {
      setSelectedSku(next[0]?.sku || '');
    }
  };

  return (
    <AdminLayout activeMenu="products" breadcrumb="HACT.  /  Vận hành cửa hàng">
      <Link to="/quan-tri/san-pham" className="back-nav-link">
        <ArrowLeft size={16} />
        <span>Quay lại quản lý sản phẩm</span>
      </Link>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Sửa mẫu và biến thể</h1>

        <div className="admin-header-actions">
          <button type="button" className="btn btn-soft-danger" onClick={handleDelete}>
            Xóa sản phẩm
          </button>
          <Link to="/quan-tri/san-pham" className="btn btn-secondary">
            Hủy
          </Link>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu và xem phía cửa hàng'}
          </button>
        </div>
      </div>

      {errorMsg && <div className="toast-banner zoom-pop">{errorMsg}</div>}

      <div className="admin-edit-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <section className="white-card">
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Thông tin cơ bản</h2>

            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="prod-name">
                  Tên sản phẩm:
                </label>
                <input
                  id="prod-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="prod-cat">
                  Danh mục sản phẩm:
                </label>
                <select
                  id="prod-cat"
                  className="form-input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {rawCategories.map((c) => (
                    <option key={c.madanhmuc} value={c.madanhmuc}>
                      {c.tendanhmuc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="prod-status">
                  Trạng thái kinh doanh:
                </label>
                <select
                  id="prod-status"
                  className="form-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="Đang bán">Đang bán</option>
                  <option value="Ngừng bán">Ngừng bán</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="prod-material">
                  Chất liệu &amp; mô tả chi tiết:
                </label>
                <input
                  id="prod-material"
                  className="form-input"
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="white-card">
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
              Danh sách biến thể (SKU)
            </h2>

            <div style={{ overflowX: 'auto' }}>
              <table className="data-table" style={{ minWidth: '580px' }}>
                <thead>
                  <tr>
                    <th>Mã SKU</th>
                    <th>Màu sắc</th>
                    <th>Kích cỡ</th>
                    <th>Giá bán</th>
                    <th>Tình trạng</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {variants.map((variant) => {
                    const isSelected = activeVariant?.sku === variant.sku;
                    const isEditing = editingSku === variant.sku;
                    return (
                      <tr
                        key={variant.sku}
                        onClick={() => setSelectedSku(variant.sku)}
                        style={{
                          cursor: 'pointer',
                          backgroundColor: isSelected ? 'var(--color-selected)' : 'transparent',
                        }}
                      >
                        <td>
                          <strong>{variant.sku}</strong>
                        </td>
                        <td>{variant.color}</td>
                        <td>{variant.size}</td>
                        <td>
                          {isEditing ? (
                            <input
                              type="number"
                              className="form-input"
                              style={{ minHeight: '36px', width: '112px', padding: '4px 8px' }}
                              value={editPrice}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setEditPrice(e.target.value)}
                            />
                          ) : (
                            formatVND(variant.price)
                          )}
                        </td>
                        <td>{variant.status}</td>
                        <td>
                          <div
                            className="table-actions-cell"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isEditing ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleConfirmVariantPrice(variant.sku)}
                              >
                                Lưu
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleStartEditVariant(variant)}
                              >
                                Sửa
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteVariant(variant.sku)}
                            >
                              Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="white-card">
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>
            Ảnh biến thể · {activeVariant?.sku || 'SKU'}
          </h2>

          {activeVariant && (
            <>
              <img
                src={activeVariant.image || sourceProduct.image}
                alt={`${name} - ${activeVariant.sku}`}
                className="variant-preview-img"
              />
              <p style={{ margin: 0, fontWeight: 700, fontSize: '15px' }}>
                {activeVariant.color} / {activeVariant.size} · {formatVND(activeVariant.price)}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={handleCyclePreviewImage}
              >
                Thay ảnh và xem trước
              </button>
            </>
          )}
        </aside>
      </div>
    </AdminLayout>
  );
}
