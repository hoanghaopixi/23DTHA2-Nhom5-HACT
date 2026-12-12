import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  apiGetFavorites,
  apiToggleFavorite,
  fetchCategories,
  fetchHealth,
  fetchOrders,
  fetchProducts,
  mapApiOrderToUi,
  mapApiProductToUi,
} from '../services/api';
import { useAuth } from './AuthContext';

const StoreContext = createContext(null);

const CART_STORAGE_KEY = 'hact_cart_items';
const FAV_STORAGE_KEY = 'hact_favorites';

function loadSavedArray(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function StoreProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [categories, setCategories] = useState([
    { id: 'all', name: 'Tất cả danh mục', navName: 'Tất cả sản phẩm', count: 0 },
  ]);
  const [rawCategories, setRawCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState(() => loadSavedArray(CART_STORAGE_KEY));
  const [favorites, setFavorites] = useState(() => loadSavedArray(FAV_STORAGE_KEY));
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [apiStatus, setApiStatus] = useState('');
  const [chatOpen, setChatOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  const refreshStoreData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const [health, apiCategories, apiProducts, apiOrders] = await Promise.all([
        fetchHealth(),
        fetchCategories(),
        fetchProducts(),
        fetchOrders(),
      ]);

      const mappedProducts = Array.isArray(apiProducts)
        ? apiProducts.map(mapApiProductToUi)
        : [];
      const mappedOrders = Array.isArray(apiOrders)
        ? apiOrders.map(mapApiOrderToUi)
        : [];
      const mappedCategories = [
        {
          id: 'all',
          name: 'Tất cả danh mục',
          navName: 'Tất cả sản phẩm',
          count: mappedProducts.length,
        },
        ...(Array.isArray(apiCategories)
          ? apiCategories.map((dm) => ({
              id: dm.duongdan,
              dbId: dm.madanhmuc,
              name: dm.tendanhmuc,
              navName: dm.tendanhmuc,
              mota: dm.mota || '',
              trangthai: dm.trangthai || 'HOAT_DONG',
              count: mappedProducts.filter((p) => p.categoryId === dm.duongdan).length,
            }))
          : []),
      ];

      setRawCategories(Array.isArray(apiCategories) ? apiCategories : []);
      setCategories(mappedCategories);
      setProducts(mappedProducts);
      setOrders(mappedOrders);
      setApiStatus(`${health.database} (${health.tongSanPham} sản phẩm)`);
    } catch {
      setApiError(
        'Không thể kết nối Backend REST API (http://localhost:8081). Vui lòng khởi chạy Spring Boot.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStoreData();
  }, [refreshStoreData]);

  // Đồng bộ danh sách yêu thích từ MySQL khi đăng nhập
  useEffect(() => {
    if (!isAuthenticated) return;
    apiGetFavorites()
      .then((list) => {
        if (Array.isArray(list)) setFavorites(list);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const toggleFavorite = async (productId) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    if (isAuthenticated) {
      try {
        await apiToggleFavorite(productId);
      } catch {
        // ignore network mismatch
      }
    }
  };

  const addToCart = (product, variant, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.sku === variant.sku);
      if (existing) {
        return prev.map((item) =>
          item.sku === variant.sku
            ? { ...item, quantity: Math.min(item.quantity + quantity, variant.stock || 99) }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          sku: variant.sku,
          color: variant.color,
          size: variant.size,
          price: variant.price,
          quantity,
          stock: variant.stock,
          image: variant.image || product.image,
        },
      ];
    });
  };

  const updateCartQty = (sku, delta) => {
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.sku !== sku) return item;
        const nextQty = Math.max(1, Math.min(item.quantity + delta, item.stock || 99));
        return { ...item, quantity: nextQty };
      })
    );
  };

  const removeCartItem = (sku) => {
    setCartItems((prev) => prev.filter((item) => item.sku !== sku));
  };

  const clearCart = () => setCartItems([]);

  const value = {
    categories,
    rawCategories,
    products,
    cartItems,
    totalCartCount,
    favorites,
    orders,
    loading,
    apiError,
    apiStatus,
    chatOpen,
    setChatOpen,
    refreshStoreData,
    toggleFavorite,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
