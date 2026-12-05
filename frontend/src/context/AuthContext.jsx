import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  apiCheckPermissions,
  apiLogin,
  apiLogout,
  apiRegister,
  apiUpdateProfile,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('hact_token') || '');
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('hact_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [permissions, setPermissions] = useState([]);

  useEffect(() => {
    if (!token) return;
    apiCheckPermissions()
      .then((res) => {
        setUser(res.nguoiDung);
        setPermissions(res.quyen || []);
        localStorage.setItem('hact_user', JSON.stringify(res.nguoiDung));
      })
      .catch(() => {
        // Token hết hạn hoặc bị thu hồi sau khi khởi động lại server
        localStorage.removeItem('hact_token');
        localStorage.removeItem('hact_user');
        setToken('');
        setUser(null);
        setPermissions([]);
      });
  }, [token]);

  const persistSession = (res) => {
    localStorage.setItem('hact_token', res.token);
    localStorage.setItem('hact_user', JSON.stringify(res.nguoiDung));
    setToken(res.token);
    setUser(res.nguoiDung);
    setPermissions(res.quyen || []);
  };

  const login = async (email, matkhau) => {
    const res = await apiLogin({ email, matkhau });
    persistSession(res);
    return res;
  };

  const register = async ({ hoten, email, matkhau, sodienthoai }) => {
    const res = await apiRegister({ hoten, email, matkhau, sodienthoai });
    persistSession(res);
    return res;
  };

  // HN5-1152: Xóa dữ liệu phiên khi đăng xuất & thu hồi token phía server
  const logout = async () => {
    try {
      if (token) await apiLogout();
    } catch {
      // Vẫn xóa phiên cục bộ nếu server đã thu hồi
    } finally {
      localStorage.removeItem('hact_token');
      localStorage.removeItem('hact_user');
      setToken('');
      setUser(null);
      setPermissions([]);
    }
  };

  const saveProfile = async (payload) => {
    const res = await apiUpdateProfile(payload);
    setUser(res.nguoiDung);
    localStorage.setItem('hact_user', JSON.stringify(res.nguoiDung));
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        permissions,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
