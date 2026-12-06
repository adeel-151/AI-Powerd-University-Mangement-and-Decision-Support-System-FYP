/**
 * Extract a guaranteed human-readable error message from Axios / custom api.js error payloads.
 */
export function getErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;

  const responseData = err.response?.data;
  if (responseData) {
    if (typeof responseData.error?.message === 'string' && responseData.error.message.trim()) {
      return responseData.error.message;
    }
    if (typeof responseData.message === 'string' && responseData.message.trim()) {
      return responseData.message;
    }
    if (typeof responseData.error === 'string' && responseData.error.trim()) {
      return responseData.error;
    }
  }

  if (typeof err.message === 'string' && err.message.trim()) {
    return err.message;
  }
  if (err.message && typeof err.message === 'object' && typeof err.message.message === 'string') {
    return err.message.message;
  }

  return fallback;
}
