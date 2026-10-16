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

module.exports = {
  metricsCollector,
  getSystemMetrics,
  metricsData,
};
