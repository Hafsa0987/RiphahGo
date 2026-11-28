// =============================================================
// RiphahGo - Main server entry point (Express)
// =============================================================
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');
const { UPLOAD_DIR } = require('./utils/helpers');

const app = express();
app.use(cors());
app.use(express.json({ limit: '12mb' })); // images are sent as base64
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'RiphahGo API is running', timestamp: new Date().toISOString() }));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` }));
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log('================================================');
    console.log('  🎓 RiphahGo Campus Guide API');
    console.log(`  🚀 http://localhost:${PORT}`);
    console.log(`  📋 Health check: http://localhost:${PORT}/api/health`);
    console.log('================================================');
  });
}

module.exports = app;
