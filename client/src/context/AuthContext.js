import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import jwt_decode from 'jwt-decode';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Set auth token in axios headers
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Check if token is expired
      try {
        const decoded = jwt_decode(token);
        const currentTime = Date.now() / 1000;
        
        if (decoded.exp < currentTime) {
          // Token expired, logout user
          logout();
          toast.error('Your session has expired. Please log in again.');
        }
      } catch (err) {
        // Invalid token, logout user
        logout();
      }
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Load user data if token exists
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get('/api/auth/me');
        setUser(res.data.data);
        setIsAuthenticated(true);
      } catch (err) {
        setError(err.response?.data?.error || 'An error occurred');
        setToken(null);
        setUser(null);
        setIsAuthenticated(false);
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  // Register user
  const register = async (userData) => {
    try {
      const res = await axios.post('/api/auth/register', userData);
      setToken(res.data.token);
      localStorage.setItem('token', res.data.token);
      setIsAuthenticated(true);
      setUser(res.data.data);
      toast.success('Registration successful!');
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
      toast.error(err.response?.data?.error || 'Registration failed');
      throw err;
    }
  };

  // Login user
  const login = async (email, password) => {
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      setToken(res.data.token);
      localStorage.setItem('token', res.data.token);
      setIsAuthenticated(true);
      setUser(res.data.data);
      toast.success('Login successful!');
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
      toast.error(err.response?.data?.error || 'Login failed');
      throw err;
    }
  };

  // Logout user
  const logout = async () => {
    try {
      await axios.post('/api/auth/logout');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setToken(null);
      setUser(null);
      setIsAuthenticated(false);
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      toast.info('You have been logged out');
    }
  };

  // Update user profile
  const updateProfile = async (userData) => {
    try {
      const res = await axios.put(`/api/users/${user._id}`, userData);
      setUser(res.data.data);
      toast.success('Profile updated successfully');
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Update failed');
      toast.error(err.response?.data?.error || 'Update failed');
      throw err;
    }
  };

  // Update password
  const updatePassword = async (passwordData) => {
    try {
      const res = await axios.put('/api/auth/update-password', passwordData);
      toast.success('Password updated successfully');
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Password update failed');
      toast.error(err.response?.data?.error || 'Password update failed');
      throw err;
    }
  };

  // Request password reset
  const forgotPassword = async (email) => {
    try {
      const res = await axios.post('/api/auth/forgot-password', { email });
      toast.success('Password reset email sent');
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Password reset request failed');
      toast.error(err.response?.data?.error || 'Password reset request failed');
      throw err;
    }
  };

  // Reset password with token
  const resetPassword = async (token, password) => {
    try {
      const res = await axios.post(`/api/auth/reset-password/${token}`, { password });
      toast.success('Password reset successful');
      return res.data;
    } catch (err) {
      setError(err.response?.data?.error || 'Password reset failed');
      toast.error(err.response?.data?.error || 'Password reset failed');
      throw err;
    }
  };

  // Clear errors
  const clearErrors = () => setError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        loading,
        error,
        register,
        login,
        logout,
        updateProfile,
        updatePassword,
        forgotPassword,
        resetPassword,
        clearErrors
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};