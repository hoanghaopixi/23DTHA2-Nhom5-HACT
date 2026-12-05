import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RequireAuth({ children, allowedRoles, loginPath = '/dang-nhap' }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return (
      <Navigate
        to={loginPath}
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.vaitro)) {
    if (user.vaitro === 'NHAN_VIEN') {
      return <Navigate to="/quan-tri/don-hang" replace />;
    }
    if (user.vaitro === 'QUAN_TRI') {
      return <Navigate to="/quan-tri" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return children;
}
