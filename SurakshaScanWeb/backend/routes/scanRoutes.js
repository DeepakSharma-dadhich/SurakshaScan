/**
 * SurakshaScan – Scan Routes
 * POST /scan → runs all security checks and returns structured results
 */

const express       = require('express');
const router        = express.Router();
const scannerService = require('../services/scannerService');

/**
 * POST /scan
 * Body: { url: string }
 * Returns: { url, timestamp, score, results[], recommendations[] }
 */
router.post('/', async (req, res) => {
  const { url } = req.body;

  // ── Validation ──────────────────────────────
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL is required' });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url.trim());
  } catch {
    return res.status(400).json({ error: 'Invalid URL format. Include http:// or https://' });
  }

  // Only allow http/https
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
    return res.status(400).json({ error: 'Only HTTP and HTTPS URLs are supported' });
  }

  // ── Run Scan ────────────────────────────────
  try {
    const results = await scannerService.runAllChecks(url.trim());
    return res.json(results);
  } catch (err) {
    console.error('[Scan Error]', err.message);
    return res.status(502).json({
      error: 'Unable to reach the target URL. The site may be offline or blocking requests.',
      detail: err.message
    });
  }
});

module.exports = router;