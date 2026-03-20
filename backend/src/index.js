require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { startTriggerEngine } = require('./triggers/parametricEngine');

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/auth', require('./routes/auth'));
app.use('/policy', require('./routes/policy'));
app.use('/claim', require('./routes/claims'));
app.use('/dashboard', require('./routes/dashboard'));
app.use('/fraud', require('./routes/fraud'));
app.use('/risk', require('./routes/risk'));
app.use('/payment', require('./routes/payment'));

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'gigshield-backend' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`GigShield API running on port ${PORT}`);
  startTriggerEngine(); // Start parametric cron engine
});
