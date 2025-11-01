import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FaUserShield, FaEnvelope, FaPaperPlane } from 'react-icons/fa';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const { forgotPassword } = useAuth();

  const onChange = (e) => {
    setEmail(e.target.value);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);
    setLoading(true);

    try {
      await forgotPassword(email);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send password reset email. Please try again.');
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
        
        <h2 className="auth-title">Forgot Password</h2>
        
        {error && <div className="alert alert-danger">{error}</div>}
        {success && (
          <div className="alert alert-success">
            Password reset email sent. Please check your inbox and follow the instructions.
          </div>
        )}
        
        {!success ? (
          <form onSubmit={onSubmit}>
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
              <small className="form-text text-muted">
                Enter the email address you used to register. We'll send you a link to reset your password.
              </small>
            </div>
            
            <button
              type="submit"
              className="btn btn-primary btn-block mt-4"
              disabled={loading}
            >
              {loading ? (
                <span>
                  <span className="spinner-border spinner-border-sm mr-2" role="status" aria-hidden="true"></span>
                  Sending...
                </span>
              ) : (
                <span>
                  <FaPaperPlane className="mr-2" /> Send Reset Link
                </span>
              )}
            </button>
          </form>
        ) : (
          <button
            onClick={() => setSuccess(false)}
            className="btn btn-outline-primary btn-block mt-4"
          >
            Send Another Reset Link
          </button>
        )}
        
        <div className="text-center mt-3">
          <p>
            Remember your password? <Link to="/login">Login</Link>
          </p>
          <p>
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;