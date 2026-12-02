const express = require('express');
const router = express.Router();

const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';

// POST /api/ai  { prompt, system? }  ->  { text }
router.post('/', async (req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key.includes('your-key-here')) {
    return res.status(503).json({ error: 'ANTHROPIC_API_KEY is not set in backend/.env' });
  }
  const { prompt, system } = req.body || {};
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'prompt is required' });
  }
  if (prompt.length > 20000) return res.status(413).json({ error: 'prompt too long' });

  try {
    const body = { model: MODEL, max_tokens: 4096, messages: [{ role: 'user', content: prompt }] };
    if (system) body.system = String(system).slice(0, 4000);
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: d.error?.message || 'Anthropic API error' });
    res.json({ text: d.content?.[0]?.text || '' });
  } catch (e) {
    res.status(502).json({ error: 'Could not reach Anthropic: ' + e.message });
  }
});

module.exports = router;
