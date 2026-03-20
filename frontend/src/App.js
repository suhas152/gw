import React, { createContext, useContext, useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BuyPolicy from './pages/BuyPolicy';
import Claims from './pages/Claims';
import AdminPanel from './pages/AdminPanel';

export const AuthContext = createContext(null);

export function useAuth() { return useContext(AuthContext); }

function PrivateRoute({ children, adminOnly }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" />;
  return children;
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });

  const login = (userData, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      <BrowserRouter>
        {user && <Navbar />}
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/policy" element={<PrivateRoute><BuyPolicy /></PrivateRoute>} />
          <Route path="/claims" element={<PrivateRoute><Claims /></PrivateRoute>} />
          <Route path="/admin" element={<PrivateRoute adminOnly><AdminPanel /></PrivateRoute>} />
          <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
}

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <nav className="bg-orange-600 text-white px-6 py-3 flex items-center justify-between shadow-lg">
      <div className="flex items-center gap-2">
        <span className="text-2xl">🛵</span>
        <span className="font-bold text-xl">GigShield</span>
        <span className="text-orange-200 text-sm ml-2">Income Protection</span>
      </div>
      <div className="flex items-center gap-4 text-sm">
        <Link to="/dashboard" className="hover:text-orange-200">Dashboard</Link>
        <Link to="/policy" className="hover:text-orange-200">Buy Policy</Link>
        <Link to="/claims" className="hover:text-orange-200">Claims</Link>
        {user?.role === 'admin' && <Link to="/admin" className="hover:text-orange-200">Admin</Link>}
        <button onClick={() => { logout(); navigate('/login'); }}
          className="bg-orange-800 px-3 py-1 rounded hover:bg-orange-900">Logout</button>
      </div>
    </nav>
  );
}
