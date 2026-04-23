/**
 * SurakshaScan – Rate Limiter Middleware
 * Limits scan requests to 2 per minute per IP
 * Prevents abuse and ensures fair usage
 */

const rateLimit = require('express-rate-limit');

const rateLimiter = rateLimit({
  windowMs:         60 * 1000,  // 1 minute window
  max:              2,           // 2 requests per window per IP
  standardHeaders:  true,        // Include RateLimit-* headers in response
  legacyHeaders:    false,

  message: {
    error:   'Rate limit exceeded',
    detail:  'You can perform 2 scans per minute. Please wait before scanning again.',
    retryIn: '60 seconds'
  },

  handler: (req, res, next, options) => {
    console.log(`[RateLimit] IP ${req.ip} hit rate limit`);
    res.status(429).json(options.message);
  },

  skip: (req) => {
    // Skip rate limiting for localhost during development
    const ip = req.ip || '';
    return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  },
  // No custom keyGenerator — let express-rate-limit use its built-in
  // IPv6-safe ipKeyGenerator automatically
});

module.exports = rateLimiter;