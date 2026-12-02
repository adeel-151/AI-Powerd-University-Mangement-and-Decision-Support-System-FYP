/**
 * UniSmart AI - Real-time System Metrics Collector
 * Captures throughput, latency distribution (avg, p95), status codes, and active traffic
 */

const metricsData = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  activeRequests: 0,
  statusCodes: {
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0,
  },
  recentLatenciesMs: [], // Circular buffer of last 500 requests
  maxLatencyBuffer: 500,
  routesHit: new Map(), // route -> count
};

function metricsCollector(req, res, next) {
  // Ignore static assets or health poll noise in latency percentiles if needed
  const startHrTime = process.hrtime();
  metricsData.totalRequests++;
  metricsData.activeRequests++;

  const routePath = req.baseUrl || req.path;
  metricsData.routesHit.set(routePath, (metricsData.routesHit.get(routePath) || 0) + 1);

  res.on('finish', () => {
    metricsData.activeRequests = Math.max(0, metricsData.activeRequests - 1);

    const diff = process.hrtime(startHrTime);
    const latencyMs = Math.round((diff[0] * 1e9 + diff[1]) / 1e6 * 100) / 100;

    // Record status category
    const codeCategory = `${Math.floor(res.statusCode / 100)}xx`;
    if (metricsData.statusCodes[codeCategory] !== undefined) {
      metricsData.statusCodes[codeCategory]++;
    }

    // Maintain circular buffer for latency
    if (metricsData.recentLatenciesMs.length >= metricsData.maxLatencyBuffer) {
      metricsData.recentLatenciesMs.shift();
    }
    metricsData.recentLatenciesMs.push(latencyMs);
  });

  next();
}

/**
 * Compute snapshot of current metrics
 */
function getSystemMetrics() {
  const memory = process.memoryUsage();
  const uptimeSeconds = process.uptime();

  // Compute avg and p95 latency
  const latencies = [...metricsData.recentLatenciesMs].sort((a, b) => a - b);
  const avgLatency = latencies.length > 0
    ? latencies.reduce((acc, curr) => acc + curr, 0) / latencies.length
    : 0;

  const p95Index = Math.floor(latencies.length * 0.95);
  const p95Latency = latencies.length > 0 ? latencies[p95Index] || latencies[latencies.length - 1] : 0;

  // Top 10 most visited routes
  const topRoutes = Array.from(metricsData.routesHit.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([route, count]) => ({ route, count }));

  return {
    uptime: {
      seconds: Math.floor(uptimeSeconds),
      formatted: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m ${Math.floor(uptimeSeconds % 60)}s`,
      startedAt: metricsData.startedAt,
    },
    traffic: {
      totalRequests: metricsData.totalRequests,
      activeRequests: metricsData.activeRequests,
      statusCodes: metricsData.statusCodes,
      averageLatencyMs: Math.round(avgLatency * 100) / 100,
      p95LatencyMs: Math.round(p95Latency * 100) / 100,
      sampleSize: latencies.length,
    },
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: {
        rssMb: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
        heapUsedMb: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMb: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
        externalMb: Math.round((memory.external / 1024 / 1024) * 100) / 100,
      },
      cpu: process.cpuUsage(),
    },
    topRoutes,
  };
}

function formatPrometheusMetrics({
  dbMetrics = {},
  wsMetrics = {},
  cacheMetrics = {},
  aiCircuitStatus = {},
} = {}) {
  const snapshot = getSystemMetrics();
  const mem = process.memoryUsage();
  const statusCodes = snapshot.traffic.statusCodes || {};
  const circuitStateCode =
    aiCircuitStatus.state === 'OPEN' ? 2 : aiCircuitStatus.state === 'HALF_OPEN' ? 1 : 0;

  const lines = [
    '# HELP unismart_uptime_seconds Backend Node.js process uptime in seconds',
    '# TYPE unismart_uptime_seconds gauge',
    `unismart_uptime_seconds ${snapshot.uptime.seconds}`,
    '',
    '# HELP unismart_http_requests_total Total HTTP requests handled since process start',
    '# TYPE unismart_http_requests_total counter',
    `unismart_http_requests_total ${snapshot.traffic.totalRequests}`,
    '',
    '# HELP unismart_http_active_requests Currently in-flight HTTP requests',
    '# TYPE unismart_http_active_requests gauge',
    `unismart_http_active_requests ${snapshot.traffic.activeRequests}`,
    '',
    '# HELP unismart_http_responses_total HTTP responses grouped by status class',
    '# TYPE unismart_http_responses_total counter',
    `unismart_http_responses_total{status_class="2xx"} ${statusCodes['2xx'] || 0}`,
    `unismart_http_responses_total{status_class="3xx"} ${statusCodes['3xx'] || 0}`,
    `unismart_http_responses_total{status_class="4xx"} ${statusCodes['4xx'] || 0}`,
    `unismart_http_responses_total{status_class="5xx"} ${statusCodes['5xx'] || 0}`,
    '',
    '# HELP unismart_http_latency_ms HTTP request latency summary in milliseconds',
    '# TYPE unismart_http_latency_ms gauge',
    `unismart_http_latency_ms{quantile="avg"} ${snapshot.traffic.averageLatencyMs}`,
    `unismart_http_latency_ms{quantile="p95"} ${snapshot.traffic.p95LatencyMs}`,
    '',
    '# HELP unismart_process_memory_bytes Node.js memory footprint in bytes',
    '# TYPE unismart_process_memory_bytes gauge',
    `unismart_process_memory_bytes{type="rss"} ${mem.rss}`,
    `unismart_process_memory_bytes{type="heap_used"} ${mem.heapUsed}`,
    `unismart_process_memory_bytes{type="heap_total"} ${mem.heapTotal}`,
    `unismart_process_memory_bytes{type="external"} ${mem.external}`,
    '',
    '# HELP unismart_db_pool_connections PostgreSQL connection pool counts',
    '# TYPE unismart_db_pool_connections gauge',
    `unismart_db_pool_connections{state="total"} ${dbMetrics.totalConnections ?? 0}`,
    `unismart_db_pool_connections{state="idle"} ${dbMetrics.idleConnections ?? 0}`,
    `unismart_db_pool_connections{state="waiting"} ${dbMetrics.waitingClients ?? 0}`,
    `unismart_db_pool_connections{state="max"} ${dbMetrics.maxAllowed ?? 20}`,
    '',
    '# HELP unismart_ws_connections Active WebSocket connection counts',
    '# TYPE unismart_ws_connections gauge',
    `unismart_ws_connections{state="active"} ${wsMetrics.activeConnections ?? 0}`,
    `unismart_ws_connections{state="authenticated"} ${wsMetrics.authenticatedConnections ?? 0}`,
    '',
    '# HELP unismart_ws_rooms Active O(1) indexed WebSocket room counts',
    '# TYPE unismart_ws_rooms gauge',
    `unismart_ws_rooms{type="user"} ${wsMetrics.userRoomsCount ?? 0}`,
    `unismart_ws_rooms{type="department"} ${wsMetrics.departmentRoomsCount ?? 0}`,
    `unismart_ws_rooms{type="channel"} ${wsMetrics.subscribedChannelsCount ?? 0}`,
    '',
    '# HELP unismart_cache_entries Active keys currently held in API memory cache',
    '# TYPE unismart_cache_entries gauge',
    `unismart_cache_entries ${cacheMetrics.activeKeys ?? cacheMetrics.size ?? 0}`,
    '',
    '# HELP unismart_ai_circuit_state AI service circuit breaker state (0=CLOSED, 1=HALF_OPEN, 2=OPEN)',
    '# TYPE unismart_ai_circuit_state gauge',
    `unismart_ai_circuit_state{service="ai-service"} ${circuitStateCode}`,
    '',
    '# HELP unismart_ai_circuit_trips_total Total times AI service circuit breaker has tripped OPEN',
    '# TYPE unismart_ai_circuit_trips_total counter',
    `unismart_ai_circuit_trips_total{service="ai-service"} ${aiCircuitStatus.totalTrips ?? 0}`,
    '',
  ];

  return lines.join('\n');
}

module.exports = {
  metricsCollector,
  getSystemMetrics,
  formatPrometheusMetrics,
  metricsData,
};
