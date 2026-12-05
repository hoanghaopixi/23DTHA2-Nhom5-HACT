import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import AdminLayout from '../components/AdminLayout';
import { formatPriceRange } from '../data/mockData';
import { useStore } from '../context/StoreContext';

// HN5-1115: Thiết kế giao diện sản phẩm và biến thể (Figma VH-05 / Quản lý sản phẩm)
export default function AdminProductsPage() {
  const { products, deleteProduct } = useStore();
  const [showAll, setShowAll] = useState(false);

  const visibleProducts = showAll ? products : products.slice(0, 4);

  return (
    <AdminLayout
      activeMenu="products"
      breadcrumb="HACT.  /  Vận hành cửa hàng"
      roleLabel="Quản trị viên"
      userLabel="Hà · Quản trị viên"
    >
      <div className="admin-page-header">
        <h1 className="admin-page-title">Quản lý sản phẩm</h1>

        <div className="admin-header-actions">
          <Link to="/danh-muc" className="btn btn-secondary">
            <LayoutGrid size={16} />
            <span>Danh mục</span>
          </Link>
          <Link to="/quan-tri/san-pham/SM01" className="btn btn-primary">
            Thêm sản phẩm
          </Link>
        </div>
      </div>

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
                      onClick={() => {
                        if (window.confirm(`Xác nhận xóa hoặc ngừng bán "${product.name}"?`)) {
                          deleteProduct(product.id);
                        }
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {products.length > 4 && (
          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? 'Thu gọn 4 mẫu chính' : `Xem tất cả ${products.length} sản phẩm`}
            </button>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
