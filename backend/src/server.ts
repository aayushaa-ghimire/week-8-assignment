import { getEnv } from './config/env';
import { connectDB } from './config/db';
import { createApp } from './app';

async function bootstrap() {
  const env = getEnv();
  await connectDB(env.mongoUri);

  const app = createApp(env.clientUrl);
  app.listen(env.port, () => {
    console.log(`Task Manager API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
