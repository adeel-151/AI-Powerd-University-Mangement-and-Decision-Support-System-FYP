const express = require('express');
const path = require('path');
const fs = require('fs');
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
const { prometheusHandler } = require('./modules/system/metrics.routes');

const app = express();

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(hpp());

// CORS configuration
const defaultOrigins = ['http://localhost:5173', 'http://localhost:5174'];
const configuredOrigins = process.env.FRONTEND_ORIGIN
  ? process.env.FRONTEND_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
  : defaultOrigins;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || configuredOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Request-ID',
    'Idempotency-Key',
    'X-Idempotency-Key',
  ],
  exposedHeaders: ['X-Request-ID'],
}));

// Global API rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 2000 : 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many requests, please try again later.',
    },
  },
});
app.use('/api/', limiter);

// Dedicated stricter rate limiter for AI generation / copilot endpoints
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 80,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AI_RATE_LIMITED',
      message: 'Too many AI requests, please wait a moment and try again.',
    },
  },
});
app.use('/api/v1/ai', aiLimiter);

// Serve uploaded complaint evidence and documents safely
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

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

// Prometheus / OpenMetrics scrape endpoint
app.get('/metrics/prometheus', prometheusHandler);

// API routes
app.use('/api', routes);

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

module.exports = app;
