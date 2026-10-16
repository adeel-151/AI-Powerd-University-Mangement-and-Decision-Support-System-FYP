const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');
const { StatusCodes } = require('http-status-codes');

const routes = require('./routes');
const errorHandler = require('./middleware/error-handler');
const notFound = require('./middleware/not-found');
const requestId = require('./middleware/request-id');
const { idempotency } = require('./middleware/idempotency');
const { metricsCollector } = require('./middleware/metrics.middleware');

const app = express();

// Security middleware
app.use(helmet());
app.use(hpp());

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Request-ID',
    'Idempotency-Key',
    'X-Idempotency-Key',
  ],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
  },
});
app.use('/api/', limiter);

// Request parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(compression());

// Idempotency protection for mutating requests
app.use(idempotency());

// Request ID middleware
app.use(requestId);

// Logging
app.use(morgan('dev'));

// Metrics collection
app.use(metricsCollector);

// Health check
app.get('/health', (_req, res) => {
  res.status(StatusCodes.OK).json({
    success: true,
    message: 'UniSmart AI Backend is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API routes
app.use('/api', routes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;
