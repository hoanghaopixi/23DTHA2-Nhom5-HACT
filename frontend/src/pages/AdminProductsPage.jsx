import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatPriceRange } from '../utils/format';
import { apiAdminCreateProduct, apiAdminDeleteProduct } from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminProductsPage() {
  const { products, rawCategories, refreshStoreData } = useStore();
  const [showAll, setShowAll] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    mamau: '',
    tensanpham: '',
    madanhmuc: '1',
    chatlieu: '100% cotton',
    masku: '',
    mausac: 'Trắng',
    kichco: 'M',
    giaban: '399000',
    soluongton: '10',
  });

  const visibleProducts = showAll ? products : products.slice(0, 10);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiAdminCreateProduct(form);
      setNotice(`Đã thêm sản phẩm ${form.tensanpham}.`);
      setForm({
        mamau: '',
        tensanpham: '',
        madanhmuc: '1',
        chatlieu: '100% cotton',
        masku: '',
        mausac: 'Trắng',
        kichco: 'M',
        giaban: '399000',
        soluongton: '10',
      });
      setShowCreate(false);
      await refreshStoreData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Xác nhận xóa hoặc ngừng bán "${product.name}"?`)) return;
    setError('');
    setNotice('');
    try {
      const res = await apiAdminDeleteProduct(product.id);
      setNotice(res.message);
      await refreshStoreData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AdminLayout activeMenu="products" breadcrumb="HACT.  /  Vận hành cửa hàng">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Quản lý sản phẩm</h1>

        <div className="admin-header-actions">
          <Link to="/quan-tri/danh-muc" className="btn btn-secondary">
            <LayoutGrid size={16} />
            <span>Danh mục</span>
          </Link>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowCreate((v) => !v)}
          >
            {showCreate ? 'Đóng biểu mẫu' : 'Thêm sản phẩm'}
          </button>
        </div>
      </div>

      {notice && <div className="notice-success-bar zoom-pop">{notice}</div>}
      {error && <div className="toast-banner zoom-pop">{error}</div>}

      {showCreate && (
        <form className="white-card zoom-pop" onSubmit={handleCreate}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Thêm sản phẩm mới</h2>
          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label">Mã mẫu</label>
              <input
                className="form-input"
                placeholder="VD: SM14"
                value={form.mamau}
                onChange={(e) => setForm({ ...form, mamau: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Tên sản phẩm</label>
              <input
                className="form-input"
                placeholder="Nhập tên sản phẩm"
                value={form.tensanpham}
                onChange={(e) => setForm({ ...form, tensanpham: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Danh mục</label>
              <select
                className="form-input"
                value={form.madanhmuc}
                onChange={(e) => setForm({ ...form, madanhmuc: e.target.value })}
              >
                {rawCategories.map((dm) => (
                  <option key={dm.madanhmuc} value={dm.madanhmuc}>
                    {dm.tendanhmuc}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Mã SKU đầu tiên</label>
              <input
                className="form-input"
                placeholder="VD: SM14-TR-M"
                value={form.masku}
                onChange={(e) => setForm({ ...form, masku: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Giá bán (₫)</label>
              <input
                type="number"
                className="form-input"
                value={form.giaban}
                onChange={(e) => setForm({ ...form, giaban: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label className="form-label">Tồn kho ban đầu</label>
              <input
                type="number"
                className="form-input"
                value={form.soluongton}
                onChange={(e) => setForm({ ...form, soluongton: e.target.value })}
                required
              />
            </div>
          </div>
          <div>
            <button type="submit" className="btn btn-primary">
              Lưu sản phẩm
            </button>
          </div>
        </form>
      )}

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tên sản phẩm</th>
              <th>Danh mục</th>
              <th>Khoảng giá</th>
              <th>Biến thể</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {visibleProducts.map((product) => (
              <tr key={product.id}>
                <td>
                  <strong>{product.name}</strong>
                </td>
                <td>{product.categoryName}</td>
                <td>{formatPriceRange(product.variants)}</td>
                <td>{product.variants.length} SKU</td>
                <td>{product.status}</td>
                <td>
                  <div className="table-actions-cell">
                    <Link
                      to={`/quan-tri/san-pham/${product.id}`}
                      className="btn btn-secondary btn-sm"
                    >
                      Sửa
                    </Link>
                    <button
                      type="button"
                      className="btn btn-outline-danger btn-sm"
                      onClick={() => handleDelete(product)}
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {products.length > 10 && (
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? 'Thu gọn danh sách' : `Xem tất cả ${products.length} sản phẩm`}
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
