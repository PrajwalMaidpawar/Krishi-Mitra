import http from 'http';
import { app } from './app';
import { ENV } from './config/env';
import { db } from './db/database';
import { wsManager } from './modules/chat/wsManager';

// Initialize in-memory database & ensure seeds are active
console.log('🌱 Checking Krishi Mitra persistent database state...');
const userCount = db.find('users').length;
const machineryCount = db.find('machinery').length;
console.log(`✅ Database ready: ${userCount} users, ${machineryCount} machinery items active.`);

const PORT = ENV.PORT || 3000;
const server = http.createServer(app);
wsManager.init(server);

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Krishi Mitra Server running on http://0.0.0.0:${PORT}`);
    console.log(`📖 Health Check: http://localhost:${PORT}/api/health`);
    console.log(`⚡ WebSocket Server: ws://0.0.0.0:${PORT}/ws/chat`);
  });
}

export default app;
