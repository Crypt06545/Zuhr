import 'dotenv/config';
import { createApp } from '../dist/bootstrap.js';

let cachedHandler;

export default async function handler(req, res) {
  if (!cachedHandler) {
    const app = await createApp();
    await app.init();
    cachedHandler = app.getHttpAdapter().getInstance();
  }

  return cachedHandler(req, res);
}
