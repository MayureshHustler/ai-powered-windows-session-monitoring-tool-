# AI-Powered Windows Session Monitoring Tool

A lightweight application that analyzes Windows event logs to track employee login/logout times for security purposes. The tool provides AI-based anomaly detection and automated email reports.

## Key Features

- **Login/Logout Tracking**: Records session durations and anomalies
- **AI-Based Anomaly Detection**: Flags unusual login times or locations
- **Automated Email Reports**: Sends daily/weekly summaries to admins
- **User-Friendly Dashboard**: Visualizes login trends and security warnings

## Limitations

- Works only on Windows 10/11
- No real-time blocking, only reporting

## Tech Stack

This application is built using the MERN stack:
- **MongoDB**: Database for storing session data and user information
- **Express.js**: Backend API framework
- **React.js**: Frontend user interface
- **Node.js**: Runtime environment

## Project Structure

```
├── client/                 # React frontend
│   ├── public/             # Static files
│   └── src/                # React source code
├── server/                 # Node.js backend
│   ├── config/             # Configuration files
│   ├── controllers/        # Request handlers
│   ├── models/             # Database models
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   └── utils/              # Utility functions
└── README.md              # Project documentation
```

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB
- Windows 10/11 (for full functionality)

### Installation

1. Clone the repository
2. Install server dependencies:
   ```
   cd server
   npm install
   ```
3. Install client dependencies:
   ```
   cd client
   npm install
   ```
4. Configure environment variables (see Configuration section)
5. Start the development servers:
   - Backend: `cd server && npm run dev`
   - Frontend: `cd client && npm start`

## Configuration

Create `.env` files in both the client and server directories with the following variables:

### Server (.env)
```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
EMAIL_SERVICE=your_email_service
EMAIL_USER=your_email_username
EMAIL_PASS=your_email_password
PORT=5000
```

### Client (.env)
```
REACT_APP_API_URL=http://localhost:5000/api
```

## License

MIT