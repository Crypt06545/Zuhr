import 'dotenv/config';

import { createApp } from './bootstrap.js';

async function bootstrap() {
  const app = await createApp();

  app.enableShutdownHooks();

  const port = Number(process.env.PORT) || 3000;

  await app.listen(port);

  const mode =
    process.env.NODE_ENV === 'production' ? 'PRODUCTION' : 'DEVELOPMENT';

  console.log(`🚀 Server running on port ${port} (${mode})`);
  console.log(`🔗 API base: http://localhost:${port}/api/v1`);
}

await bootstrap();
