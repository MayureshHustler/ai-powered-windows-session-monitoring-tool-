import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout Components
import Dashboard from './components/layout/Dashboard';
import PrivateRoute from './components/routing/PrivateRoute';

// Auth Pages
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ForgotPassword from './components/auth/ForgotPassword';

// Dashboard Pages
import Home from './components/pages/Home';
import SessionsList from './components/pages/sessions/SessionsList';
import SessionDetail from './components/pages/sessions/SessionDetail';
import AnomaliesList from './components/pages/anomalies/AnomaliesList';
import AnomalyDetail from './components/pages/anomalies/AnomalyDetail';
import UsersList from './components/pages/users/UsersList';
import UserDetail from './components/pages/users/UserDetail';
import UserProfile from './components/pages/users/UserProfile';
import ReportsList from './components/pages/reports/ReportsList';
import ReportDetail from './components/pages/reports/ReportDetail';
import GenerateReport from './components/pages/reports/GenerateReport';
import Settings from './components/pages/settings/Settings';

function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        <div className="spinner"></div>
        <p>Loading application...</p>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={!isAuthenticated ? <Login /> : <Navigate to="/" />} />
        <Route path="/register" element={!isAuthenticated ? <Register /> : <Navigate to="/" />} />
        <Route path="/forgot-password" element={!isAuthenticated ? <ForgotPassword /> : <Navigate to="/" />} />
        
        {/* Dashboard Routes */}
        <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>}>
          <Route index element={<Home />} />
          
          {/* Sessions Routes */}
          <Route path="sessions" element={<SessionsList />} />
          <Route path="sessions/:id" element={<SessionDetail />} />
          
          {/* Anomalies Routes */}
          <Route path="anomalies" element={<AnomaliesList />} />
          <Route path="anomalies/:id" element={<AnomalyDetail />} />
          
          {/* Users Routes */}
          <Route path="users" element={<UsersList />} />
          <Route path="users/:id" element={<UserDetail />} />
          <Route path="profile" element={<UserProfile />} />
          
          {/* Reports Routes */}
          <Route path="reports" element={<ReportsList />} />
          <Route path="reports/:id" element={<ReportDetail />} />
          <Route path="reports/generate" element={<GenerateReport />} />
          
          {/* Settings Route */}
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;