import { app } from './app.js';
import { testDatabaseConnection } from './config/db.js';
import { env } from './config/env.js';

async function bootstrap(): Promise<void> {
  try {
    await testDatabaseConnection();
    console.log(`Connected to MySQL database "${env.DB_NAME}"`);
  } catch (err) {
    console.error('Warning: could not connect to MySQL at startup:', (err as Error).message);
  }

  app.listen(env.PORT, () => {
    console.log(`Shop API server running on http://localhost:${env.PORT}`);
  });
}

bootstrap();
