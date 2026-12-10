import app from './app.js';
import { env } from './config/env.js';
import { seedStore } from './store/seed.js';

async function start() {
  if (env.seedData) {
    await seedStore();
  }

  const server = app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
    console.log(`API docs available at http://localhost:${env.port}/docs`);
    if (env.seedData) {
      console.log('Seeded demo accounts: demo@osumare.test / DemoPass123! | admin@osumare.test / AdminPass123!');
    }
  });

  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}, shutting down...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start();
