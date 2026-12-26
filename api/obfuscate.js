const { createEngine } = require('../lib/js-obfuscator');

// Safety limits so one request can't lock up a serverless instance.
const MAX_CODE_LENGTH = 200000;     // ~200 KB of input source
const MAX_ITERATION_COUNT = 300;    // the engine re-runs its "find min code"
                                     // search this many times; each run is O(code length)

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
    const result = obfuscate(code, variableCandidates, iterationCount);

    return res.status(200).json({ success: true, result });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message || 'Unknown error.' });
  }
};
