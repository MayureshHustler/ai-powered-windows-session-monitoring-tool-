import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FaHome,
  FaUserClock,
  FaExclamationTriangle,
  FaUsers,
  FaFileAlt,
  FaCog,
  FaChartLine,
  FaSignOutAlt,
  FaUserShield
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';

const Sidebar = ({ collapsed, user }) => {
  const location = useLocation();
  const { logout } = useAuth();

  const isAdmin = user?.role === 'admin';

  const navItems = [
    {
      path: '/',
      name: 'Dashboard',
      icon: <FaHome />,
      exact: true
    },
    {
      path: '/sessions',
      name: 'Sessions',
      icon: <FaUserClock />,
      exact: false
    },
    {
      path: '/anomalies',
      name: 'Anomalies',
      icon: <FaExclamationTriangle />,
      exact: false
    },
    {
      path: '/reports',
      name: 'Reports',
      icon: <FaFileAlt />,
      exact: false
    },
    {
      path: '/users',
      name: 'Users',
      icon: <FaUsers />,
      exact: false,
      adminOnly: true
    },
    {
      path: '/settings',
      name: 'Settings',
      icon: <FaCog />,
      exact: false
    }
  ];

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') {
      return true;
    }
    return location.pathname.startsWith(path) && path !== '/';
  };

  return (
    <div className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`} style={{ width: collapsed ? '60px' : '250px' }}>
      <div className="sidebar-header p-3 d-flex align-items-center justify-content-center">
        {!collapsed ? (
          <h4 className="text-white mb-0">Session Monitor</h4>
        ) : (
          <FaUserShield size={24} color="white" />
        )}
      </div>

      <div className="sidebar-user p-3 text-center">
        {!collapsed ? (
          <>
            <div className="user-avatar mb-2">
              <FaUserShield size={40} color="white" />
            </div>
            <h6 className="text-white mb-0">{user?.username || 'User'}</h6>
            <small className="text-light">{user?.role || 'user'}</small>
          </>
        ) : (
          <div className="user-avatar-small">
            <FaUserShield size={24} color="white" />
          </div>
        )}
      </div>

      <ul className="sidebar-nav p-0">
        {navItems.map((item, index) => {
          // Skip admin-only items for non-admin users
          if (item.adminOnly && !isAdmin) {
            return null;
          }

          return (
            <li key={index} className={`sidebar-nav-item ${isActive(item.path) ? 'active' : ''}`}>
              <Link 
                to={item.path} 
                className={`d-flex align-items-center p-3 text-white ${isActive(item.path) ? 'bg-primary' : ''}`}
              >
                <span className="sidebar-icon mr-3">{item.icon}</span>
                {!collapsed && <span className="sidebar-text">{item.name}</span>}
              </Link>
            </li>
          );
        })}

        <li className="sidebar-nav-item">
          <button 
            onClick={logout} 
            className="d-flex align-items-center p-3 text-white w-100 bg-transparent border-0"
          >
            <span className="sidebar-icon mr-3"><FaSignOutAlt /></span>
            {!collapsed && <span className="sidebar-text">Logout</span>}
          </button>
        </li>
      </ul>

      {!collapsed && (
        <div className="sidebar-footer p-3 text-center">
          <small className="text-light">AI-Powered Session Monitor v1.0</small>
        </div>
      )}
    </div>
  );
};

export default Sidebar;