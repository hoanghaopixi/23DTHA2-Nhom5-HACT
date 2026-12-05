import React, { createContext, useContext, useMemo, useState } from 'react';
import { INITIAL_CART_ITEMS, INITIAL_ORDERS, INITIAL_PRODUCTS } from '../data/mockData';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [cartItems, setCartItems] = useState(INITIAL_CART_ITEMS);
  const [favorites, setFavorites] = useState([]);
  const [orders, setOrders] = useState(INITIAL_ORDERS);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const toggleFavorite = (productId) => {
    setFavorites((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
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

  const updateProduct = (updatedProduct) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
    );
  };

  const deleteProduct = (productId) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const value = {
    products,
    cartItems,
    totalCartCount,
    favorites,
    orders,
    toggleFavorite,
    addToCart,
    updateCartQty,
    removeCartItem,
    updateProduct,
    deleteProduct,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
