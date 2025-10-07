const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const http = require("http");
const path = require("path");
const { connectDB } = require('./config/database');
require("dotenv").config();
// Import routes
const authRoutes = require('./routes/authRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const bookingRoutes2 = require('./routes/bookingRoutes2');
const statusRoutes = require('./routes/statusRoutes');

const app = express();
const server = http.createServer(app);

// Connect to database
connectDB();


// Update CORS configuration to allow credentials
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://136.185.14.8:5559'
];

app.use(cors({
  origin: function(origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

// app.use(cors(
//   {
    
//     credentials: true
//   }
// ));

// Middleware
app.use(express.json());
app.use(cookieParser()); // Add this line to parse cookies

// Serve static files from uploads folder
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api', bookingRoutes);
app.use('/api/v2/bookings', bookingRoutes2);
app.use('/api/status', statusRoutes);
// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});


// Start server
server.listen(process.env.PORT, () => {
  console.log(`🚀 Server running on port ${process.env.PORT}`);
});

