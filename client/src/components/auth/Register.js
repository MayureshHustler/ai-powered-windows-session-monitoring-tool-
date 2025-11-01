import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaUserShield, FaEnvelope, FaLock, FaUserPlus, FaBuilding, FaWindows } from 'react-icons/fa';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    password2: '',
    windowsUsername: '',
    department: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { register } = useAuth();
  const navigate = useNavigate();

  const { username, email, password, password2, windowsUsername, department } = formData;

  const onChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate passwords match
    if (password !== password2) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      // Remove password2 from data sent to API
      const { password2, ...registerData } = formData;
      await register(registerData);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-logo">
          <FaUserShield size={50} color="#3f51b5" />
        </div>
        
        <h2 className="auth-title">Register for Session Monitor</h2>
        
        {error && <div className="alert alert-danger">{error}</div>}
        
        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label htmlFor="username" className="form-label">Username</label>
            <div className="input-group">
              <span className="input-group-text">
                <FaUserShield />
              </span>
              <input
                type="text"
                className="form-control"
                id="username"
                name="username"
                value={username}
                onChange={onChange}
                placeholder="Enter your username"
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="email" className="form-label">Email Address</label>
            <div className="input-group">
              <span className="input-group-text">
                <FaEnvelope />
              </span>
              <input
                type="email"
                className="form-control"
                id="email"
                name="email"
                value={email}
                onChange={onChange}
                placeholder="Enter your email"
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="windowsUsername" className="form-label">Windows Username</label>
            <div className="input-group">
              <span className="input-group-text">
                <FaWindows />
              </span>
              <input
                type="text"
                className="form-control"
                id="windowsUsername"
                name="windowsUsername"
                value={windowsUsername}
                onChange={onChange}
                placeholder="Enter your Windows username"
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="department" className="form-label">Department</label>
            <div className="input-group">
              <span className="input-group-text">
                <FaBuilding />
              </span>
              <input
                type="text"
                className="form-control"
                id="department"
                name="department"
                value={department}
                onChange={onChange}
                placeholder="Enter your department"
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="password" className="form-label">Password</label>
            <div className="input-group">
              <span className="input-group-text">
                <FaLock />
              </span>
              <input
                type="password"
                className="form-control"
                id="password"
                name="password"
                value={password}
                onChange={onChange}
                placeholder="Enter your password"
                minLength="6"
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="password2" className="form-label">Confirm Password</label>
            <div className="input-group">
              <span className="input-group-text">
                <FaLock />
              </span>
              <input
                type="password"
                className="form-control"
                id="password2"
                name="password2"
                value={password2}
                onChange={onChange}
                placeholder="Confirm your password"
                minLength="6"
                required
              />
            </div>
          </div>
          
          <button
            type="submit"
            className="btn btn-primary btn-block mt-4"
            disabled={loading}
          >
            {loading ? (
              <span>
                <span className="spinner-border spinner-border-sm mr-2" role="status" aria-hidden="true"></span>
                Registering...
              </span>
            ) : (
              <span>
                <FaUserPlus className="mr-2" /> Register
              </span>
            )}
          </button>
        </form>
        
        <div className="text-center mt-3">
          <p>
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;