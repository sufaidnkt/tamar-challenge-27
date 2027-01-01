require('dotenv').config();
// Suppress noisy deprecation warnings from third-party packages (util.isArray etc.)
process.removeAllListeners('warning');
const connectDB = require('./config/db');
const app = require('./app');

const PORT = process.env.PORT || 3000;

(async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
})();
