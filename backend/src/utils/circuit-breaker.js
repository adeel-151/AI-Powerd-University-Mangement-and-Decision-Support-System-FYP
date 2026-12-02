const logger = require('../config/logger');

const STATES = {
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF_OPEN',
};

/**
 * Lightweight Circuit Breaker for resilient downstream HTTP/AI microservice calls.
 */
class CircuitBreaker {
  constructor(name, options = {}) {
    this.name = name;
    this.failureThreshold = options.failureThreshold ?? 3;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 30000;
    this.state = STATES.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.totalTrips = 0;
    this.lastFailureTime = null;
    this.lastError = null;
  }

  _canAttempt() {
    if (this.state === STATES.CLOSED) return true;
    if (this.state === STATES.OPEN) {
      const elapsed = Date.now() - (this.lastFailureTime || 0);
      if (elapsed >= this.resetTimeoutMs) {
        this.state = STATES.HALF_OPEN;
        logger.info(`CircuitBreaker [${this.name}] transitioned to HALF_OPEN for probe`);
        return true;
      }
      return false;
    }
    return true; // HALF_OPEN allows probe
  }

  recordSuccess() {
    if (this.state !== STATES.CLOSED) {
      logger.info(`CircuitBreaker [${this.name}] recovered -> CLOSED`);
    }
    this.state = STATES.CLOSED;
    this.failureCount = 0;
    this.successCount += 1;
    this.lastError = null;
  }

  recordFailure(err) {
    this.failureCount += 1;
    this.lastFailureTime = Date.now();
    this.lastError = err?.message || 'Unknown downstream error';

    if (this.state === STATES.HALF_OPEN || this.failureCount >= this.failureThreshold) {
      if (this.state !== STATES.OPEN) {
        this.totalTrips += 1;
        logger.warn(`CircuitBreaker [${this.name}] OPENED (${this.failureCount} failures): ${this.lastError}`);
      }
      this.state = STATES.OPEN;
    }
  }

  async execute(actionFn, fallbackFn = null) {
    if (!this._canAttempt()) {
      if (typeof fallbackFn === 'function') {
        return fallbackFn(new Error(`CircuitBreaker [${this.name}] is OPEN`));
      }
      throw new Error(`CircuitBreaker [${this.name}] is OPEN`);
    }

    try {
      const result = await actionFn();
      this.recordSuccess();
      return result;
    } catch (err) {
      this.recordFailure(err);
      if (typeof fallbackFn === 'function') {
        return fallbackFn(err);
      }
      throw err;
    }
  }

  getStatus() {
    return {
      name: this.name,
      state: this.state,
      failureCount: this.failureCount,
      failureThreshold: this.failureThreshold,
      successCount: this.successCount,
      totalTrips: this.totalTrips,
      resetTimeoutMs: this.resetTimeoutMs,
      lastFailureAt: this.lastFailureTime ? new Date(this.lastFailureTime).toISOString() : null,
      lastError: this.lastError,
    };
  }
}

const aiCircuitBreaker = new CircuitBreaker('python-ai-service', {
  failureThreshold: 3,
  resetTimeoutMs: 30000,
});

module.exports = {
  CircuitBreaker,
  CIRCUIT_STATES: STATES,
  aiCircuitBreaker,
};
