import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaBars, FaBell, FaUser, FaSignOutAlt, FaCog } from 'react-icons/fa';

const Navbar = ({ toggleSidebar }) => {
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
    if (notificationsOpen) setNotificationsOpen(false);
  };

  const toggleNotifications = () => {
    setNotificationsOpen(!notificationsOpen);
    if (dropdownOpen) setDropdownOpen(false);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <nav className="navbar bg-white p-3 shadow-sm">
      <div className="d-flex justify-content-between align-items-center w-100">
        <div className="d-flex align-items-center">
          <button 
            className="btn btn-sm btn-outline-secondary mr-3" 
            onClick={toggleSidebar}
          >
            <FaBars />
          </button>
          <h5 className="mb-0">AI-Powered Windows Session Monitor</h5>
        </div>

        <div className="d-flex align-items-center">
          {/* Notifications */}
          <div className="position-relative mr-3">
            <button 
              className="btn btn-sm btn-outline-secondary position-relative" 
              onClick={toggleNotifications}
            >
              <FaBell />
              {/* Notification badge - show if there are unread notifications */}
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
                3
                <span className="visually-hidden">unread notifications</span>
              </span>
            </button>

            {/* Notifications dropdown */}
            {notificationsOpen && (
              <div className="dropdown-menu dropdown-menu-end show" style={{ position: 'absolute', right: 0, top: '40px', width: '300px' }}>
                <h6 className="dropdown-header">Notifications</h6>
                <div className="dropdown-divider"></div>
                
                <Link to="/anomalies/123" className="dropdown-item d-flex align-items-center p-2">
                  <div className="mr-3 text-danger">
                    <FaBell />
                  </div>
                  <div>
                    <div className="small text-gray-500">Today at 10:30 AM</div>
                    <span className="font-weight-bold">Critical anomaly detected for user john.doe</span>
                  </div>
                </Link>
                
                <Link to="/anomalies/456" className="dropdown-item d-flex align-items-center p-2">
                  <div className="mr-3 text-warning">
                    <FaBell />
                  </div>
                  <div>
                    <div className="small text-gray-500">Yesterday at 8:45 PM</div>
                    <span>Unusual login time detected for user jane.smith</span>
                  </div>
                </Link>
                
                <Link to="/reports/789" className="dropdown-item d-flex align-items-center p-2">
                  <div className="mr-3 text-info">
                    <FaBell />
                  </div>
                  <div>
                    <div className="small text-gray-500">June 21, 2023</div>
                    <span>Weekly report has been generated</span>
                  </div>
                </Link>
                
                <div className="dropdown-divider"></div>
                <Link to="/anomalies" className="dropdown-item text-center small text-gray-500">View all notifications</Link>
              </div>
            )}
          </div>

          {/* User dropdown */}
          <div className="position-relative">
            <button 
              className="btn btn-sm btn-outline-secondary d-flex align-items-center" 
              onClick={toggleDropdown}
            >
              <FaUser className="mr-1" />
              <span className="ml-1">{user?.username || 'User'}</span>
            </button>

            {/* User dropdown menu */}
            {dropdownOpen && (
              <div className="dropdown-menu dropdown-menu-end show" style={{ position: 'absolute', right: 0, top: '40px' }}>
                <h6 className="dropdown-header">{user?.email || 'user@example.com'}</h6>
                <div className="dropdown-divider"></div>
                <Link to="/profile" className="dropdown-item">
                  <FaUser className="mr-2" /> Profile
                </Link>
                <Link to="/settings" className="dropdown-item">
                  <FaCog className="mr-2" /> Settings
                </Link>
                <div className="dropdown-divider"></div>
                <button onClick={handleLogout} className="dropdown-item">
                  <FaSignOutAlt className="mr-2" /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;