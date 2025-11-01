import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import { useAuth } from '../../context/AuthContext';

const Dashboard = () => {
  const { user } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <div className="dashboard-container">
      <Sidebar collapsed={sidebarCollapsed} user={user} />
      
      <div className="main-content" style={{ marginLeft: sidebarCollapsed ? '60px' : '250px' }}>
        <Navbar toggleSidebar={toggleSidebar} user={user} />
        
        <div className="content-wrapper p-3">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;