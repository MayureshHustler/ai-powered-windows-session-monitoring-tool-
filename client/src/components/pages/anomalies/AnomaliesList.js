import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../../context/AuthContext';
import { toast } from 'react-toastify';
import { 
  FaExclamationTriangle, 
  FaSearch, 
  FaFilter, 
  FaCalendarAlt,
  FaDownload,
  FaSync,
  FaChevronLeft,
  FaChevronRight
} from 'react-icons/fa';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const AnomaliesList = () => {
  const { user } = useAuth();
  const [anomalies, setAnomalies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 1
  });
  
  // Filter states
  const [filters, setFilters] = useState({
    windowsUsername: '',
    anomalyType: '',
    severity: '',
    status: '',
    startDate: null,
    endDate: null
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchAnomalies();
  }, [pagination.page, pagination.limit]);

  const fetchAnomalies = async () => {
    setLoading(true);
    setError(null);

    try {
      // Build query parameters
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };

      // Add filters if they exist
      if (filters.windowsUsername) params.windowsUsername = filters.windowsUsername;
      if (filters.anomalyType) params.anomalyType = filters.anomalyType;
      if (filters.severity) params.severity = filters.severity;
      if (filters.status) params.status = filters.status;
      if (filters.startDate) params.startDate = filters.startDate.toISOString();
      if (filters.endDate) params.endDate = filters.endDate.toISOString();

      const res = await axios.get('/api/anomalies', { params });
      
      setAnomalies(res.data.data);
      setPagination({
        page: res.data.pagination.page,
        limit: res.data.pagination.limit,
        total: res.data.pagination.total,
        pages: res.data.pagination.pages
      });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch anomalies');
      toast.error(err.response?.data?.error || 'Failed to fetch anomalies');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (date, name) => {
    setFilters(prev => ({ ...prev, [name]: date }));
  };

  const applyFilters = (e) => {
    e.preventDefault();
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
    fetchAnomalies();
  };

  const resetFilters = () => {
    setFilters({
      windowsUsername: '',
      anomalyType: '',
      severity: '',
      status: '',
      startDate: null,
      endDate: null
    });
    setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
    fetchAnomalies();
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.pages) return;
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const handleLimitChange = (e) => {
    const newLimit = parseInt(e.target.value);
    setPagination(prev => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const exportAnomalies = async () => {
    try {
      // Build query parameters for export (all anomalies with current filters)
      const params = { export: true };
      
      // Add filters if they exist
      if (filters.windowsUsername) params.windowsUsername = filters.windowsUsername;
      if (filters.anomalyType) params.anomalyType = filters.anomalyType;
      if (filters.severity) params.severity = filters.severity;
      if (filters.status) params.status = filters.status;
      if (filters.startDate) params.startDate = filters.startDate.toISOString();
      if (filters.endDate) params.endDate = filters.endDate.toISOString();

      const res = await axios.get('/api/anomalies/export', { 
        params,
        responseType: 'blob'
      });
      
      // Create a download link
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `anomalies-export-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success('Anomalies exported successfully');
    } catch (err) {
      toast.error('Failed to export anomalies');
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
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

  return (
    <div className="anomalies-list">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <FaExclamationTriangle className="mr-2" /> Anomalies
        </h1>
        
        <div>
          <button 
            className="btn btn-outline-primary mr-2" 
            onClick={() => setShowFilters(!showFilters)}
          >
            <FaFilter className="mr-1" /> {showFilters ? 'Hide Filters' : 'Show Filters'}
          </button>
          
          <button 
            className="btn btn-outline-success mr-2" 
            onClick={exportAnomalies}
          >
            <FaDownload className="mr-1" /> Export
          </button>
          
          <button 
            className="btn btn-outline-secondary" 
            onClick={fetchAnomalies}
          >
            <FaSync className="mr-1" /> Refresh
          </button>
        </div>
      </div>
      
      {/* Filters */}
      {showFilters && (
        <div className="card mb-4">
          <div className="card-body">
            <h5 className="card-title mb-3">Filter Anomalies</h5>
            
            <form onSubmit={applyFilters}>
              <div className="row">
                <div className="col-md-3">
                  <div className="form-group">
                    <label>Windows Username</label>
                    <input
                      type="text"
                      className="form-control"
                      name="windowsUsername"
                      value={filters.windowsUsername}
                      onChange={handleFilterChange}
                      placeholder="Enter username"
                    />
                  </div>
                </div>
                
                <div className="col-md-3">
                  <div className="form-group">
                    <label>Anomaly Type</label>
                    <select
                      className="form-control"
                      name="anomalyType"
                      value={filters.anomalyType}
                      onChange={handleFilterChange}
                    >
                      <option value="">All Types</option>
                      <option value="unusual_time">Unusual Time</option>
                      <option value="unusual_location">Unusual Location</option>
                      <option value="concurrent_login">Concurrent Login</option>
                      <option value="rapid_login">Rapid Login</option>
                      <option value="after_hours">After Hours</option>
                      <option value="weekend_login">Weekend Login</option>
                      <option value="short_session">Short Session</option>
                      <option value="long_session">Long Session</option>
                      <option value="failed_attempts">Failed Attempts</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                </div>
                
                <div className="col-md-3">
                  <div className="form-group">
                    <label>Severity</label>
                    <select
                      className="form-control"
                      name="severity"
                      value={filters.severity}
                      onChange={handleFilterChange}
                    >
                      <option value="">All Severities</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                </div>
                
                <div className="col-md-3">
                  <div className="form-group">
                    <label>Status</label>
                    <select
                      className="form-control"
                      name="status"
                      value={filters.status}
                      onChange={handleFilterChange}
                    >
                      <option value="">All Statuses</option>
                      <option value="new">New</option>
                      <option value="reviewing">Reviewing</option>
                      <option value="resolved">Resolved</option>
                      <option value="false_positive">False Positive</option>
                      <option value="ignored">Ignored</option>
                    </select>
                  </div>
                </div>
              </div>
              
              <div className="row mt-3">
                <div className="col-md-6">
                  <div className="form-group">
                    <label>Start Date</label>
                    <div className="input-group">
                      <div className="input-group-prepend">
                        <span className="input-group-text">
                          <FaCalendarAlt />
                        </span>
                      </div>
                      <DatePicker
                        selected={filters.startDate}
                        onChange={(date) => handleDateChange(date, 'startDate')}
                        className="form-control"
                        placeholderText="Select start date"
                        dateFormat="yyyy-MM-dd"
                        maxDate={filters.endDate || new Date()}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="col-md-6">
                  <div className="form-group">
                    <label>End Date</label>
                    <div className="input-group">
                      <div className="input-group-prepend">
                        <span className="input-group-text">
                          <FaCalendarAlt />
                        </span>
                      </div>
                      <DatePicker
                        selected={filters.endDate}
                        onChange={(date) => handleDateChange(date, 'endDate')}
                        className="form-control"
                        placeholderText="Select end date"
                        dateFormat="yyyy-MM-dd"
                        minDate={filters.startDate}
                        maxDate={new Date()}
                      />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="d-flex justify-content-end mt-3">
                <button 
                  type="button" 
                  className="btn btn-outline-secondary mr-2"
                  onClick={resetFilters}
                >
                  Reset
                </button>
                
                <button type="submit" className="btn btn-primary">
                  <FaSearch className="mr-1" /> Apply Filters
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Error message */}
      {error && (
        <div className="alert alert-danger">{error}</div>
      )}
      
      {/* Anomalies table */}
      <div className="card">
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center p-5">
              <div className="spinner"></div>
              <p className="mt-3">Loading anomalies...</p>
            </div>
          ) : anomalies.length > 0 ? (
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead>
                  <tr>
                    <th>Windows Username</th>
                    <th>Anomaly Type</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Timestamp</th>
                    <th>Confidence</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {anomalies.map(anomaly => (
                    <tr key={anomaly._id}>
                      <td>{anomaly.windowsUsername}</td>
                      <td>
                        {anomaly.anomalyType.split('_').map(word => 
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </td>
                      <td>
                        <span className={`severity ${getSeverityClass(anomaly.severity)}`}>
                          {anomaly.severity.charAt(0).toUpperCase() + anomaly.severity.slice(1)}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${getStatusClass(anomaly.status)}`}>
                          {anomaly.status.split('_').map(word => 
                            word.charAt(0).toUpperCase() + word.slice(1)
                          ).join(' ')}
                        </span>
                      </td>
                      <td>{formatDate(anomaly.timestamp)}</td>
                      <td>{Math.round(anomaly.confidence * 100)}%</td>
                      <td>
                        <Link 
                          to={`/anomalies/${anomaly._id}`} 
                          className="btn btn-sm btn-outline-primary"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center p-5">
              <p className="text-muted">No anomalies found</p>
            </div>
          )}
        </div>
        
        {/* Pagination */}
        {anomalies.length > 0 && (
          <div className="card-footer d-flex justify-content-between align-items-center">
            <div>
              Showing {(pagination.page - 1) * pagination.limit + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} anomalies
            </div>
            
            <div className="d-flex align-items-center">
              <select 
                className="form-control form-control-sm mr-3" 
                style={{ width: '80px' }}
                value={pagination.limit}
                onChange={handleLimitChange}
              >
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
              
              <ul className="pagination mb-0">
                <li className={`page-item ${pagination.page === 1 ? 'disabled' : ''}`}>
                  <button 
                    className="page-link" 
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                  >
                    <FaChevronLeft />
                  </button>
                </li>
                
                {/* Page numbers */}
                {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                  // Show pages around current page
                  let pageNum;
                  if (pagination.pages <= 5) {
                    pageNum = i + 1;
                  } else if (pagination.page <= 3) {
                    pageNum = i + 1;
                  } else if (pagination.page >= pagination.pages - 2) {
                    pageNum = pagination.pages - 4 + i;
                  } else {
                    pageNum = pagination.page - 2 + i;
                  }
                  
                  return (
                    <li 
                      key={pageNum} 
                      className={`page-item ${pagination.page === pageNum ? 'active' : ''}`}
                    >
                      <button 
                        className="page-link" 
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </button>
                    </li>
                  );
                })}
                
                <li className={`page-item ${pagination.page === pagination.pages ? 'disabled' : ''}`}>
                  <button 
                    className="page-link" 
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages}
                  >
                    <FaChevronRight />
                  </button>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnomaliesList;