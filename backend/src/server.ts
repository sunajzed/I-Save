import { createApp } from './app';
import { env, validateEnv } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  const { valid, missing } = validateEnv();
  console.log(`INSTAFLUX API listening on port ${env.port} (${env.nodeEnv})`);
  if (!valid) {
    console.warn(
      `[WARNING] Missing required environment variables: ${missing.join(', ')}. Live media retrieval will return a configuration error until set.`
    );
  }
});
