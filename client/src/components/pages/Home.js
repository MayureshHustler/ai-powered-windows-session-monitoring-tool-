import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { 
  FaUserClock, 
  FaExclamationTriangle, 
  FaUsers, 
  FaCalendarAlt,
  FaClock,
  FaChartLine,
  FaExclamationCircle,
  FaCheckCircle
} from 'react-icons/fa';
import { Line, Bar, Pie } from 'react-chartjs-2';
import { Chart, registerables } from 'chart.js';

// Register Chart.js components
Chart.register(...registerables);

const Home = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    sessions: {
      total: 0,
      today: 0,
      byDay: []
    },
    anomalies: {
      total: 0,
      bySeverity: {},
      byType: {}
    },
    users: {
      total: 0,
      active: 0
    }
  });
  const [recentAnomalies, setRecentAnomalies] = useState([]);
  const [recentSessions, setRecentSessions] = useState([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Fetch session stats
        const sessionsRes = await axios.get('/api/sessions/stats/overview');
        
        // Fetch anomaly stats
        const anomaliesRes = await axios.get('/api/anomalies/stats/overview');
        
        // Fetch user stats (admin only)
        let usersRes = { data: { data: { totalUsers: 0, activeUsers: 0 } } };
        if (user.role === 'admin') {
          usersRes = await axios.get('/api/users/stats/overview');
        }
        
        // Fetch recent anomalies
        const recentAnomaliesRes = await axios.get('/api/anomalies?limit=5&sort=-createdAt');
        
        // Fetch recent sessions
        const recentSessionsRes = await axios.get('/api/sessions?limit=5&sort=-timestamp');
        
        // Update state with fetched data
        setStats({
          sessions: sessionsRes.data.data,
          anomalies: anomaliesRes.data.data,
          users: {
            total: usersRes.data.data.totalUsers,
            active: usersRes.data.data.activeUsers
          }
        });
        
        setRecentAnomalies(recentAnomaliesRes.data.data);
        setRecentSessions(recentSessionsRes.data.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load dashboard data');
        console.error('Dashboard data error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user.role]);

  // Format date for display
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Get severity class for styling
  const getSeverityClass = (severity) => {
    switch (severity) {
      case 'critical': return 'severity-critical';
      case 'high': return 'severity-high';
      case 'medium': return 'severity-medium';
      case 'low': return 'severity-low';
      default: return '';
    }
  };

  // Session chart data
  const sessionChartData = {
    labels: stats.sessions.byDay?.map(day => day._id) || [],
    datasets: [
      {
        label: 'Sessions',
        data: stats.sessions.byDay?.map(day => day.count) || [],
        fill: false,
        backgroundColor: '#3f51b5',
        borderColor: '#3f51b5',
      },
    ],
  };

  // Anomaly severity chart data
  const anomalySeverityData = {
    labels: Object.keys(stats.anomalies.bySeverity || {}),
    datasets: [
      {
        label: 'Anomalies by Severity',
        data: Object.values(stats.anomalies.bySeverity || {}),
        backgroundColor: [
          '#4caf50', // low
          '#ff9800', // medium
          '#f44336', // high
          '#d32f2f', // critical
        ],
        borderWidth: 1,
      },
    ],
  };

  // Anomaly type chart data
  const anomalyTypeData = {
    labels: Object.keys(stats.anomalies.byType || {}),
    datasets: [
      {
        label: 'Anomalies by Type',
        data: Object.values(stats.anomalies.byType || {}),
        backgroundColor: [
          '#3f51b5',
          '#2196f3',
          '#00bcd4',
          '#009688',
          '#4caf50',
          '#8bc34a',
        ],
        borderWidth: 1,
      },
    ],
  };

  if (loading) {
    return (
      <div className="text-center p-5">
        <div className="spinner"></div>
        <p className="mt-3">Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-danger m-3">
        <h4 className="alert-heading">Error Loading Dashboard</h4>
        <p>{error}</p>
        <button 
          className="btn btn-outline-danger" 
          onClick={() => window.location.reload()}
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="dashboard-home">
      <h1 className="mb-4">Dashboard</h1>
      
      {/* Stats Cards */}
      <div className="row mb-4">
        <div className="col-md-3">
          <div className="stats-card">
            <div className="stats-card-icon text-primary">
              <FaUserClock />
            </div>
            <div className="stats-card-value">{stats.sessions.total}</div>
            <div className="stats-card-label">Total Sessions</div>
            <div className="mt-2 small text-success">
              <FaCalendarAlt className="mr-1" /> {stats.sessions.today} today
            </div>
          </div>
        </div>
        
        <div className="col-md-3">
          <div className="stats-card">
            <div className="stats-card-icon text-danger">
              <FaExclamationTriangle />
            </div>
            <div className="stats-card-value">{stats.anomalies.total}</div>
            <div className="stats-card-label">Anomalies Detected</div>
            <div className="mt-2 small text-danger">
              <FaExclamationCircle className="mr-1" /> 
              {stats.anomalies.bySeverity?.critical || 0} critical
            </div>
          </div>
        </div>
        
        <div className="col-md-3">
          <div className="stats-card">
            <div className="stats-card-icon text-info">
              <FaUsers />
            </div>
            <div className="stats-card-value">{stats.users.total}</div>
            <div className="stats-card-label">Total Users</div>
            <div className="mt-2 small text-info">
              <FaCheckCircle className="mr-1" /> {stats.users.active} active
            </div>
          </div>
        </div>
        
        <div className="col-md-3">
          <div className="stats-card">
            <div className="stats-card-icon text-success">
              <FaClock />
            </div>
            <div className="stats-card-value">
              {stats.sessions.avgDuration ? 
                Math.round(stats.sessions.avgDuration / 60) : 0}
            </div>
            <div className="stats-card-label">Avg. Session (mins)</div>
            <div className="mt-2 small text-success">
              <FaChartLine className="mr-1" /> Based on all sessions
            </div>
          </div>
        </div>
      </div>
      
      {/* Charts */}
      <div className="row mb-4">
        <div className="col-md-8">
          <div className="chart-container">
            <h5 className="mb-3">Sessions Over Time</h5>
            <Line 
              data={sessionChartData} 
              options={{
                responsive: true,
                plugins: {
                  legend: {
                    position: 'top',
                  },
                  title: {
                    display: false,
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      precision: 0
                    }
                  }
                }
              }}
            />
          </div>
        </div>
        
        <div className="col-md-4">
          <div className="chart-container mb-4">
            <h5 className="mb-3">Anomalies by Severity</h5>
            <Pie 
              data={anomalySeverityData} 
              options={{
                responsive: true,
                plugins: {
                  legend: {
                    position: 'bottom',
                  },
                },
              }}
            />
          </div>
          
          <div className="chart-container">
            <h5 className="mb-3">Anomalies by Type</h5>
            <Bar 
              data={anomalyTypeData} 
              options={{
                responsive: true,
                plugins: {
                  legend: {
                    display: false,
                  },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: {
                      precision: 0
                    }
                  }
                }
              }}
            />
          </div>
        </div>
      </div>
      
      {/* Recent Activity */}
      <div className="row">
        <div className="col-md-6">
          <div className="card mb-4">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Recent Anomalies</h5>
              <Link to="/anomalies" className="btn btn-sm btn-outline-primary">View All</Link>
            </div>
            <div className="card-body p-0">
              {recentAnomalies.length > 0 ? (
                <table className="table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Type</th>
                      <th>Severity</th>
                      <th>Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAnomalies.map(anomaly => (
                      <tr key={anomaly._id}>
                        <td>{anomaly.windowsUsername}</td>
                        <td>{anomaly.anomalyType}</td>
                        <td>
                          <span className={getSeverityClass(anomaly.severity)}>
                            {anomaly.severity}
                          </span>
                        </td>
                        <td>{formatDate(anomaly.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center p-4">
                  <p className="text-muted">No recent anomalies detected</p>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="col-md-6">
          <div className="card mb-4">
            <div className="card-header d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Recent Sessions</h5>
              <Link to="/sessions" className="btn btn-sm btn-outline-primary">View All</Link>
            </div>
            <div className="card-body p-0">
              {recentSessions.length > 0 ? (
                <table className="table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Event</th>
                      <th>Time</th>
                      <th>Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSessions.map(session => (
                      <tr key={session._id}>
                        <td>{session.windowsUsername}</td>
                        <td>{session.eventType}</td>
                        <td>{formatDate(session.timestamp)}</td>
                        <td>
                          {session.duration ? 
                            `${Math.round(session.duration / 60)} mins` : 
                            'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center p-4">
                  <p className="text-muted">No recent sessions recorded</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;