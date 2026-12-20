import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  apiAddToCart,
  apiClearCart,
  apiGetCart,
  apiGetFavorites,
  apiRemoveCartItem,
  apiToggleFavorite,
  apiUpdateCartItem,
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
  const { isAuthenticated, user } = useAuth();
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
  }, [refreshStoreData, isAuthenticated, user?.manguoidung, user?.vaitro]);

  const prevUserIdRef = useRef(null);

  // Đồng bộ danh sách yêu thích & giỏ hàng từ MySQL khi đăng nhập / dọn dẹp dữ liệu riêng tư khi đăng xuất
  useEffect(() => {
    const currentUserId = isAuthenticated ? user?.manguoidung ?? 'AUTH' : null;
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = currentUserId;

    if (!isAuthenticated) {
      setFavorites([]);
      if (prevUserId !== null) {
        // Khi vừa đăng xuất khỏi tài khoản, xóa giỏ hàng cục bộ để không rò sang phiên người khác
        setCartItems([]);
      }
      return;
    }
    apiGetFavorites()
      .then((list) => {
        if (Array.isArray(list)) setFavorites(list);
      })
      .catch(() => {});

    apiGetCart()
      .then(async (res) => {
        const rawList = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : Array.isArray(res?.chitiet)
          ? res.chitiet
          : Array.isArray(res?.danhSach)
          ? res.danhSach
          : null;
        if (!rawList) return;

        // Nếu khách vãng lai đã chọn hàng rồi mới đăng nhập và giỏ CSDL đang trống, đẩy giỏ cục bộ lên CSDL
        if (rawList.length === 0 && prevUserId === null) {
          const guestItems = loadSavedArray(CART_STORAGE_KEY);
          if (guestItems.length > 0) {
            for (const g of guestItems) {
              if (!g?.sku) continue;
              try {
                await apiAddToCart({
                  mabienthe: g.variantId,
                  masku: g.sku,
                  soluong: Math.max(1, Number(g.quantity || 1)),
                });
              } catch {
                // bỏ qua biến thể hết hàng khi đồng bộ
              }
            }
            const synced = await apiGetCart().catch(() => null);
            const syncedList = Array.isArray(synced?.items) ? synced.items : [];
            if (syncedList.length > 0) {
              rawList.push(...syncedList);
            }
          }
        }

        const normalized = rawList
          .map((row) => {
            const bt = row.bienthe || row;
            const sp = row.sanpham || bt.sanpham || {};
            const sku = row.masku || bt.masku || row.sku || '';
            if (!sku) return null;
            return {
              variantId: row.mabienthe ?? bt.mabienthe ?? row.variantId ?? null,
              productId: row.mamau || sp.mamau || row.productId || sku.split('-')[0],
              name: row.tensanpham || sp.tensanpham || row.name || sku,
              sku,
              color: row.mausac || bt.mausac || row.color || '',
              size: row.kichco || bt.kichco || row.size || '',
              price: Number(row.giaban ?? bt.giaban ?? row.price ?? 0),
              quantity: Math.max(1, Number(row.soluong ?? row.quantity ?? 1)),
              stock: Number(row.soluongton ?? bt.soluongton ?? row.stock ?? 0),
              image:
                row.hinhanh ||
                bt.hinhanh ||
                sp.anhdaidien ||
                row.image ||
                '/images/ao-somi-poplin-trang.png',
            };
          })
          .filter(Boolean);
        setCartItems(normalized);
      })
      .catch(() => {
        // Bỏ qua nếu Backend chưa triển khai GET /api/gio-hang
      });
  }, [isAuthenticated, user?.manguoidung]);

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

  // HN5-1057 & HN5-1130: Thêm sản phẩm vào giỏ hàng (kiểm tra tồn kho & kết nối POST /api/gio-hang)
  const addToCart = async (product, variant, quantity = 1) => {
    if (!product || !variant) {
      return { ok: false, message: 'Vui lòng chọn đầy đủ màu sắc và kích cỡ sản phẩm.' };
    }

    const qtyToAdd = Number(quantity);
    if (!Number.isInteger(qtyToAdd) || qtyToAdd < 1) {
      return { ok: false, message: 'Số lượng thêm vào giỏ phải là số nguyên từ 1 trở lên.' };
    }

    const availableStock = Number(variant.stock ?? 0);
    if (availableStock <= 0 || variant.status === 'Hết hàng' || variant.status === 'Ngừng bán') {
      return {
        ok: false,
        message: `Biến thể ${variant.sku} hiện đã hết hàng hoặc ngừng kinh doanh.`,
      };
    }

    const existing = cartItems.find((item) => item.sku === variant.sku);
    const prevQty = existing ? existing.quantity : 0;
    const nextTotalQty = prevQty + qtyToAdd;

    if (nextTotalQty > availableStock) {
      const remaining = Math.max(0, availableStock - prevQty);
      return {
        ok: false,
        message:
          remaining === 0
            ? `Giỏ hàng đã có đủ ${prevQty}/${availableStock} chiếc còn lại của mã ${variant.sku}.`
            : `Chỉ có thể thêm tối đa ${remaining} chiếc nữa cho mã ${variant.sku} (trong giỏ đã có ${prevQty}/${availableStock}).`,
      };
    }

    const prevSnapshot = cartItems;
    const nextItem = {
      variantId: variant.id ?? null,
      productId: product.id,
      name: product.name,
      sku: variant.sku,
      color: variant.color,
      size: variant.size,
      price: Number(variant.price || 0),
      quantity: nextTotalQty,
      stock: availableStock,
      image: variant.image || product.image,
    };

    setCartItems((prev) =>
      existing
        ? prev.map((item) => (item.sku === variant.sku ? nextItem : item))
        : [...prev, nextItem]
    );

    if (isAuthenticated) {
      try {
        await apiAddToCart({
          mabienthe: variant.id,
          masku: variant.sku,
          soluong: qtyToAdd,
        });
        return {
          ok: true,
          quantityAdded: qtyToAdd,
          totalInCart: nextTotalQty,
          syncedWithApi: true,
        };
      } catch (err) {
        if (err.status === 404 || err.status === 405 || err.status === 501 || !err.status) {
          return {
            ok: true,
            quantityAdded: qtyToAdd,
            totalInCart: nextTotalQty,
            syncedWithApi: false,
            missingEndpoint: 'POST /api/gio-hang',
          };
        }
        setCartItems(prevSnapshot);
        return { ok: false, message: err.message };
      }
    }

    return {
      ok: true,
      quantityAdded: qtyToAdd,
      totalInCart: nextTotalQty,
      syncedWithApi: false,
    };
  };

  const getVariantBySku = useCallback(
    (sku) => {
      for (const product of products) {
        const variant = (product.variants || []).find((v) => v.sku === sku);
        if (variant) return { product, variant };
      }
      return null;
    },
    [products]
  );

  // HN5-1056: Sửa số lượng trong giỏ hàng (kiểm tra tồn kho thực tế & đồng bộ PATCH /api/gio-hang/{id})
  const setCartItemQty = async (sku, rawQuantity) => {
    const target = cartItems.find((item) => item.sku === sku);
    if (!target) {
      return { ok: false, message: 'Không tìm thấy sản phẩm trong giỏ hàng.' };
    }

    const parsed = Number(rawQuantity);
    if (!Number.isInteger(parsed) || parsed < 1) {
      return { ok: false, message: 'Số lượng sản phẩm phải là số nguyên từ 1 trở lên.' };
    }

    const liveMatch = getVariantBySku(sku);
    const liveVariant = liveMatch?.variant || null;
    const maxStock =
      liveVariant && typeof liveVariant.stock === 'number'
        ? liveVariant.stock
        : typeof target.stock === 'number'
        ? target.stock
        : 0;

    if (maxStock <= 0) {
      return {
        ok: false,
        message: `Biến thể ${sku} hiện đã hết hàng trong kho, không thể tăng số lượng.`,
      };
    }

    if (parsed > maxStock) {
      return {
        ok: false,
        maxStock,
        message: `Số lượng yêu cầu vượt quá tồn kho hiện tại (${sku} chỉ còn ${maxStock} chiếc).`,
      };
    }

    const prevQuantity = target.quantity;
    if (parsed === prevQuantity) {
      return { ok: true, quantity: parsed, syncedWithApi: true };
    }

    const nextVariantId = liveVariant?.id ?? target.variantId;
    const nextPrice = liveVariant?.price ?? target.price;

    setCartItems((prev) =>
      prev.map((item) =>
        item.sku === sku
          ? {
              ...item,
              variantId: nextVariantId,
              price: nextPrice,
              stock: maxStock,
              quantity: parsed,
            }
          : item
      )
    );

    if (isAuthenticated) {
      const apiTargetId = nextVariantId ?? sku;
      try {
        await apiUpdateCartItem(apiTargetId, parsed);
        return { ok: true, quantity: parsed, syncedWithApi: true };
      } catch (err) {
        if (err.status === 404 || err.status === 405 || err.status === 501 || !err.status) {
          return {
            ok: true,
            quantity: parsed,
            syncedWithApi: false,
            missingEndpoint: `PATCH /api/gio-hang/${apiTargetId}`,
          };
        }
        setCartItems((prev) =>
          prev.map((item) =>
            item.sku === sku ? { ...item, quantity: prevQuantity } : item
          )
        );
        return { ok: false, message: err.message };
      }
    }

    return { ok: true, quantity: parsed, syncedWithApi: false };
  };

  const updateCartQty = async (sku, delta) => {
    const target = cartItems.find((item) => item.sku === sku);
    if (!target) {
      return { ok: false, message: 'Không tìm thấy sản phẩm trong giỏ hàng.' };
    }
    return setCartItemQty(sku, target.quantity + delta);
  };

  // HN5-1059: Xóa sản phẩm khỏi giỏ hàng (kết nối DELETE /api/gio-hang/{id})
  const removeCartItem = async (sku) => {
    const target = cartItems.find((item) => item.sku === sku);
    if (!target) {
      return { ok: false, message: 'Không tìm thấy sản phẩm cần xóa trong giỏ hàng.' };
    }

    const prevSnapshot = cartItems;
    const liveVariant = getVariantBySku(sku)?.variant;
    const apiTargetId = liveVariant?.id ?? target.variantId ?? sku;

    setCartItems((prev) => prev.filter((item) => item.sku !== sku));

    if (isAuthenticated) {
      try {
        await apiRemoveCartItem(apiTargetId);
        return { ok: true, removedItem: target, syncedWithApi: true };
      } catch (err) {
        if (err.status === 404 || err.status === 405 || err.status === 501 || !err.status) {
          return {
            ok: true,
            removedItem: target,
            syncedWithApi: false,
            missingEndpoint: `DELETE /api/gio-hang/${apiTargetId}`,
          };
        }
        setCartItems(prevSnapshot);
        return { ok: false, message: err.message };
      }
    }

    return { ok: true, removedItem: target, syncedWithApi: false };
  };

  const clearCart = async () => {
    const prevSnapshot = cartItems;
    setCartItems([]);
    if (isAuthenticated) {
      try {
        await apiClearCart();
        return { ok: true, syncedWithApi: true };
      } catch (err) {
        if (err.status === 404 || err.status === 405 || err.status === 501 || !err.status) {
          return { ok: true, syncedWithApi: false, missingEndpoint: 'DELETE /api/gio-hang' };
        }
        setCartItems(prevSnapshot);
        return { ok: false, message: err.message };
      }
    }
    return { ok: true, syncedWithApi: false };
  };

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
    setCartItemQty,
    getVariantBySku,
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
