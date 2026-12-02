require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const path = require('path');
const express = require('express');
const cors = require('cors');

require('./db');
const app = express();

app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/] }));
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (_req, res) => {
  const key = process.env.ANTHROPIC_API_KEY;
  res.json({ ok: true, ai: !!key && !key.includes('your-key-here') });
});
app.use('/api/ai', require('./routes/ai'));
app.use('/api/state', require('./routes/state'));

// Serve the frontend so http://localhost:3001 is the whole app
app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`ChefOps running → http://localhost:${PORT}`));
