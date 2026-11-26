const { handleCorsPreflight, sendJson, sendError, parseBody, normalizeLanguage } = require('../lib/util');
const { checkRateLimit, getClientIp } = require('../lib/ratelimit');
const { generateCodeWithGemini } = require('../lib/gemini');

module.exports = async function handler(req, res) {
  if (handleCorsPreflight(req, res)) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendError(res, 405, `Method ${req.method} Not Allowed`);
  }

  // Rate limiting per IP (20 req / min)
  const clientIp = getClientIp(req);
  const rateLimit = checkRateLimit(`ip:${clientIp}`, 20, 60 * 1000);
  res.setHeader('X-RateLimit-Limit', '20');
  res.setHeader('X-RateLimit-Remaining', String(rateLimit.remaining));
  res.setHeader('X-RateLimit-Reset', String(rateLimit.resetSeconds));

  if (!rateLimit.allowed) {
    res.setHeader('Retry-After', String(rateLimit.resetSeconds));
    return sendError(
      res,
      429,
      `Rate limit reached. Please wait ${rateLimit.resetSeconds}s before trying again.`,
      { 'Retry-After': String(rateLimit.resetSeconds) }
    );
  }

  // Parse body
  let body;
  try {
    body = await parseBody(req);
  } catch (err) {
    return sendError(res, 400, err.message || 'Invalid JSON body');
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt || prompt.length < 5 || prompt.length > 2000) {
    return sendError(
      res,
      400,
      'Prompt must be between 5 and 2000 characters.'
    );
  }

  const rawLanguage = body.language || 'python';
  const language = normalizeLanguage(rawLanguage);
  if (!language) {
    return sendError(
      res,
      400,
      `Unsupported language "${rawLanguage}". Supported: Python, JavaScript, TypeScript, Java, C++, C, SQL, Go.`
    );
  }

  try {
    const result = await generateCodeWithGemini(prompt, language);
    return sendJson(res, 200, {
      code: result.code,
      explanation: result.explanation,
      dependencies: result.dependencies,
      language,
      model: result.model,
    });
  } catch (err) {
    const statusCode = err.status || 500;
    const msg = statusCode === 429
      ? 'Gemini API limit reached. Try again in a minute.'
      : err.message || 'Error generating code.';
    return sendError(res, statusCode, msg);
  }
};
