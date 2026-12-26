const { createEngine } = require('../lib/js-obfuscator');

// Safety limits so one request can't lock up a serverless instance.
const MAX_CODE_LENGTH = 200000;     // ~200 KB of input source
const MAX_ITERATION_COUNT = 300;    // the engine re-runs its "find min code"
                                     // search this many times; each run is O(code length)

// Branding comment wrapped around every obfuscated result.
const TELEGRAM_LINK = 'https://t.me/BJ_DEVS';

// NOTE: Vercel's serverless functions run with the server's clock, which is
// UTC by default. If you want the timestamp in a specific timezone, set the
// TZ environment variable on the project (e.g. "Asia/Dhaka"), or convert
// explicitly here instead of using the local Date getters.
const formatTimestamp = (date) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
    + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const makeBanner = () => `/* Obfuscated at ${formatTimestamp(new Date())} Developer On Telegram ${TELEGRAM_LINK} */`;

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Use POST.' });
  }

  try {
    const body = req.body && typeof req.body === 'object' ? req.body : JSON.parse(req.body || '{}');

    const code = typeof body.code === 'string' ? body.code : '';
    if (!code) {
      return res.status(400).json({ success: false, error: 'Field "code" is required.' });
    }
    if (code.length > MAX_CODE_LENGTH) {
      return res.status(400).json({
        success: false,
        error: `Code is too long (max ${MAX_CODE_LENGTH} characters).`
      });
    }

    let iterationCount = parseInt(body.iterationCount, 10);
    if (!Number.isFinite(iterationCount) || iterationCount < 1) iterationCount = 50;
    if (iterationCount > MAX_ITERATION_COUNT) iterationCount = MAX_ITERATION_COUNT;

    const variableCandidates = typeof body.variableCandidates === 'string'
      ? body.variableCandidates.split('')
      : [];

    const optionOverrides = {
      useVariable: body.useVariable !== undefined ? !!body.useVariable : true,
      nodejs: !!body.nodejs
    };

    const blacklistKeys = [
      'upperCase', 'lowerCase', 'number', 'space', 'dollar', 'percent',
      'asterisk', 'underscore', 'equals', 'singleQuotes', 'doubleQuotes',
      'backtick', 'dot', 'slash', 'backslash', 'curlyBrackets', 'angleBrackets'
    ];
    const blacklistOverrides = {};
    for (const key of blacklistKeys) {
      if (body[key] !== undefined) blacklistOverrides[key] = !!body[key];
    }

    const { obfuscate } = createEngine(optionOverrides, blacklistOverrides);
    const obfuscatedCode = obfuscate(code, variableCandidates, iterationCount);

    const banner = makeBanner();
    const result = `${banner}\n${obfuscatedCode}\n\n${banner}`;

    return res.status(200).json({ success: true, result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Unknown error.' });
  }
};
