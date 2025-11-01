import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'react-toastify';
import { 
  FaExclamationTriangle, 
  FaArrowLeft, 
  FaUser, 
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaQuestionCircle,
  FaEye,
  FaEdit,
  FaUserClock
} from 'react-icons/fa';

const AnomalyDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [anomaly, setAnomaly] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updateStatus, setUpdateStatus] = useState({
    status: '',
    reviewNotes: ''
  });
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetchAnomalyDetails();
  }, [id]);

  const fetchAnomalyDetails = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await axios.get(`/api/anomalies/${id}`);
      setAnomaly(res.data.data);
      
      // If there's a session ID, fetch the session details
      if (res.data.data.sessionId) {
        const sessionRes = await axios.get(`/api/sessions/${res.data.data.sessionId._id}`);
        setSession(sessionRes.data.data);
      }
      
      // Initialize update status with current values
      setUpdateStatus({
        status: res.data.data.status,
        reviewNotes: res.data.data.reviewNotes || ''
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch anomaly details');
      toast.error(err.response?.data?.error || 'Failed to fetch anomaly details');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (e) => {
    setUpdateStatus({ ...updateStatus, [e.target.name]: e.target.value });
  };

  const updateAnomalyStatus = async (e) => {
    e.preventDefault();
    setIsUpdating(true);

    try {
      const res = await axios.put(`/api/anomalies/${id}`, updateStatus);
      setAnomaly(res.data.data);
      toast.success('Anomaly status updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update anomaly status');
    } finally {
      setIsUpdating(false);
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Get severity class
  const getSeverityClass = (severity) => {
    switch (severity) {
      case 'low':
        return 'severity-low';
      case 'medium':
        return 'severity-medium';
      case 'high':
        return 'severity-high';
      case 'critical':
        return 'severity-critical';
      default:
        return '';
    }
  };

  // Get status class
  const getStatusClass = (status) => {
    switch (status) {
      case 'new':
        return 'badge-danger';
      case 'reviewing':
        return 'badge-warning';
      case 'resolved':
        return 'badge-success';
      case 'false_positive':
        return 'badge-info';
      case 'ignored':
        return 'badge-secondary';
      default:
        return 'badge-secondary';
    }
  };

  // Get status icon
  const getStatusIcon = (status) => {
    switch (status) {
      case 'new':
        return <FaExclamationTriangle />;
      case 'reviewing':
        return <FaEye />;
      case 'resolved':
        return <FaCheckCircle />;
      case 'false_positive':
        return <FaTimesCircle />;
      case 'ignored':
        return <FaQuestionCircle />;
      default:
        return <FaQuestionCircle />;
    }
  };

  if (loading) {
    return (
      <div className="text-center p-5">
        <div className="spinner"></div>
        <p className="mt-3">Loading anomaly details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger">
        {error}
        <button 
          className="btn btn-primary mt-3"
          onClick={() => navigate('/anomalies')}
        >
          Back to Anomalies
        </button>
      </div>
    );
  }

  if (!anomaly) {
    return (
      <div className="alert alert-warning">
        Anomaly not found
        <button 
          className="btn btn-primary mt-3"
          onClick={() => navigate('/anomalies')}
        >
          Back to Anomalies
        </button>
      </div>
    );
  }

  return (
    <div className="anomaly-detail">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <FaExclamationTriangle className="mr-2" /> Anomaly Details
        </h1>
        
        <Link to="/anomalies" className="btn btn-outline-secondary">
          <FaArrowLeft className="mr-1" /> Back to Anomalies
        </Link>
      </div>
      
      {/* Anomaly Overview */}
      <div className="card mb-4">
        <div className="card-header d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Anomaly Overview</h5>
          <span className={`badge ${getStatusClass(anomaly.status)}`}>
            {getStatusIcon(anomaly.status)} {anomaly.status.split('_').map(word => 
              word.charAt(0).toUpperCase() + word.slice(1)
            ).join(' ')}
          </span>
        </div>
        <div className="card-body">
          <div className="row">
            <div className="col-md-6">
              <p>
                <strong>Windows Username:</strong> {anomaly.windowsUsername}
              </p>
              <p>
                <strong>Anomaly Type:</strong> {anomaly.anomalyType.split('_').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1)
                ).join(' ')}
              </p>
              <p>
                <strong>Severity:</strong> 
                <span className={`severity ${getSeverityClass(anomaly.severity)} ml-2`}>
                  {anomaly.severity.charAt(0).toUpperCase() + anomaly.severity.slice(1)}
                </span>
              </p>
              <p>
                <strong>Confidence:</strong> {Math.round(anomaly.confidence * 100)}%
              </p>
            </div>
            <div className="col-md-6">
              <p>
                <strong>Detected At:</strong> {formatDate(anomaly.timestamp)}
              </p>
              {anomaly.reviewedAt && (
                <>
                  <p>
                    <strong>Reviewed At:</strong> {formatDate(anomaly.reviewedAt)}
                  </p>
                  <p>
                    <strong>Reviewed By:</strong> {anomaly.reviewedBy ? anomaly.reviewedBy.username : 'N/A'}
                  </p>
                </>
              )}
            </div>
          </div>
          
          <div className="mt-3">
            <h6>Description</h6>
            <p className="mb-0">{anomaly.description}</p>
          </div>
          
          {anomaly.reviewNotes && (
            <div className="mt-3">
              <h6>Review Notes</h6>
              <p className="mb-0">{anomaly.reviewNotes}</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Related Session */}
      {session && (
        <div className="card mb-4">
          <div className="card-header">
            <h5 className="mb-0">
              <FaUserClock className="mr-2" /> Related Session
            </h5>
          </div>
          <div className="card-body">
            <div className="row">
              <div className="col-md-6">
                <p>
                  <strong>Event Type:</strong> 
                  <span className={`badge ml-2 ${session.eventType === 'login' ? 'badge-success' : 
                    session.eventType === 'logout' ? 'badge-danger' : 
                    session.eventType === 'lock' ? 'badge-warning' : 
                    session.eventType === 'unlock' ? 'badge-info' : 'badge-secondary'}`}>
                    {session.eventType}
                  </span>
                </p>
                <p>
                  <strong>Timestamp:</strong> {formatDate(session.timestamp)}
                </p>
                {session.duration && (
                  <p>
                    <strong>Duration:</strong> {Math.floor(session.duration / 3600)}h {Math.floor((session.duration % 3600) / 60)}m
                  </p>
                )}
              </div>
              <div className="col-md-6">
                <p>
                  <strong>IP Address:</strong> {session.ipAddress || 'N/A'}
                </p>
                <p>
                  <strong>Hostname:</strong> {session.hostname || 'N/A'}
                </p>
                <p>
                  <strong>Event ID:</strong> {session.eventId}
                </p>
              </div>
            </div>
            
            <div className="mt-3">
              <Link to={`/sessions/${session._id}`} className="btn btn-outline-primary">
                <FaEye className="mr-1" /> View Full Session Details
              </Link>
            </div>
          </div>
        </div>
      )}
      
      {/* Update Status */}
      {user && user.role === 'admin' && (
        <div className="card">
          <div className="card-header">
            <h5 className="mb-0">
              <FaEdit className="mr-2" /> Update Status
            </h5>
          </div>
          <div className="card-body">
            <form onSubmit={updateAnomalyStatus}>
              <div className="form-group">
                <label>Status</label>
                <select
                  className="form-control"
                  name="status"
                  value={updateStatus.status}
                  onChange={handleStatusChange}
                  required
                >
                  <option value="new">New</option>
                  <option value="reviewing">Reviewing</option>
                  <option value="resolved">Resolved</option>
                  <option value="false_positive">False Positive</option>
                  <option value="ignored">Ignored</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Review Notes</label>
                <textarea
                  className="form-control"
                  name="reviewNotes"
                  value={updateStatus.reviewNotes}
                  onChange={handleStatusChange}
                  rows="4"
                  placeholder="Add notes about this anomaly..."
                ></textarea>
              </div>
              
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <>
                    <span className="spinner-border spinner-border-sm mr-2" role="status" aria-hidden="true"></span>
                    Updating...
                  </>
                ) : (
                  'Update Status'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnomalyDetail;