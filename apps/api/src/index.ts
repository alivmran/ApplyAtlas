import { createApp } from './app.js';
import { env } from './config/env.js';
import { startReminderScheduler } from './services/reminders.service.js';

const app = createApp();

startReminderScheduler();

app.listen(env.API_PORT, () => {
  console.log(
    `[ApplyAtlas API] Listening on http://localhost:${env.API_PORT} (${env.NODE_ENV})`
  );
});
