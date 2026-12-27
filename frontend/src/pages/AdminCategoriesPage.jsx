import React, { useState } from 'react';
import AdminLayout from '../components/AdminLayout';
import {
  apiAdminCreateCategory,
  apiAdminDeleteCategory,
  apiAdminUpdateCategory,
} from '../services/api';
import { useStore } from '../context/StoreContext';

export default function AdminCategoriesPage() {
  const { rawCategories, categories, refreshStoreData } = useStore();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await apiAdminCreateCategory({ tendanhmuc: name, mota: desc });
      setName('');
      setDesc('');
      setNotice('Đã thêm danh mục mới.');
      await refreshStoreData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveEdit = async (id) => {
    setError('');
    setNotice('');
    try {
      await apiAdminUpdateCategory(id, { tendanhmuc: editName, mota: editDesc });
      setEditingId(null);
      setNotice('Đã cập nhật thông tin danh mục.');
      await refreshStoreData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (dm) => {
    if (!window.confirm(`Xác nhận xóa danh mục "${dm.tendanhmuc}"?`)) return;
    setError('');
    setNotice('');
    try {
      const res = await apiAdminDeleteCategory(dm.madanhmuc);
      setNotice(res.message);
      await refreshStoreData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AdminLayout activeMenu="categories" breadcrumb="HACT.  /  Vận hành cửa hàng  /  Danh mục">
      <div className="admin-page-header">
        <h1 className="admin-page-title">Quản lý danh mục</h1>
      </div>

      {notice && <div className="notice-success-bar zoom-pop">{notice}</div>}
      {error && <div className="toast-banner zoom-pop">{error}</div>}

      <form className="white-card" onSubmit={handleCreate}>
        <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700 }}>Thêm danh mục mới</h2>
        <div className="form-grid-2">
          <div className="form-field">
            <label className="form-label">Tên danh mục</label>
            <input
              className="form-input"
              placeholder="Nhập tên danh mục"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label className="form-label">Mô tả</label>
            <input
              className="form-input"
              placeholder="Mô tả ngắn hiển thị cho danh mục"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
        </div>
        <div>
          <button type="submit" className="btn btn-primary">
            Thêm danh mục
          </button>
        </div>
      </form>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tên danh mục</th>
              <th>Mô tả</th>
              <th>Số sản phẩm</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rawCategories.map((dm) => {
              const count = categories.find((c) => c.dbId === dm.madanhmuc)?.count ?? 0;
              const isEditing = editingId === dm.madanhmuc;
              const isVisible = dm.trangthai === 'HOAT_DONG';
              return (
                <tr key={dm.madanhmuc}>
                  <td>
                    {isEditing ? (
                      <input
                        className="form-input"
                        style={{ minHeight: '36px' }}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                      />
                    ) : (
                      <strong>{dm.tendanhmuc}</strong>
                    )}
                  </td>
                  <td style={{ color: 'var(--color-muted)', maxWidth: '340px' }}>
                    {isEditing ? (
                      <input
                        className="form-input"
                        style={{ minHeight: '36px' }}
                        placeholder="Mô tả ngắn"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                      />
                    ) : (
                      dm.mota || 'Chưa có mô tả'
                    )}
                  </td>
                  <td>{count} sản phẩm</td>
                  <td>
                    <span
                      className="status-pill"
                      style={
                        isVisible
                          ? { backgroundColor: '#eef6ef', color: '#1b5e20' }
                          : { backgroundColor: '#f2ece9', color: '#62575b' }
                      }
                    >
                      {isVisible ? 'Đang hiển thị' : 'Đang ẩn'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions-cell">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSaveEdit(dm.madanhmuc)}
                          >
                            Lưu
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditingId(null)}
                          >
                            Hủy
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setEditingId(dm.madanhmuc);
                              setEditName(dm.tendanhmuc);
                              setEditDesc(dm.mota || '');
                            }}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleDelete(dm)}
                          >
                            Xóa
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  );
}
