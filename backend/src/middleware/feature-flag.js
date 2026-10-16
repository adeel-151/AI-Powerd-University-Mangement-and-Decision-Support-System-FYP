const { StatusCodes } = require('http-status-codes');
const { featureFlagService } = require('../services/feature-flag.service');

/**
 * Require a feature flag to be enabled
 * Returns 403 Forbidden if feature is disabled
 * @param {string} flagKey
 */
function requireFeatureFlag(flagKey) {
  return (_req, res, next) => {
    if (!featureFlagService.isEnabled(flagKey)) {
      return res.status(StatusCodes.FORBIDDEN).json({
        success: false,
        errorCode: 'FEATURE_DISABLED',
        message: `The '${flagKey}' feature is currently disabled by system administration.`,
      });
    }
    next();
  };
}

module.exports = {
  requireFeatureFlag,
};
