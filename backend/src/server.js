import app from './app.js';
import pool from './config/db.js';
import { port } from './config/env.js';

const server = app.listen(port, () => console.log(`Sweety API listening on http://localhost:${port}`));

// Close the HTTP server and DB pool cleanly on Ctrl+C / container stop.
function shutdown() {
  server.close(() => pool.end().then(() => process.exit(0)));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
