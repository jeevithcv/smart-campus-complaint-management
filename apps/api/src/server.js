import 'dotenv/config';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { escalateOverdueComplaints } from './services/escalation.js';

const port = Number(process.env.PORT || 4000);

try {
  await connectDatabase(process.env.MONGODB_URI);
  const runEscalations = () => escalateOverdueComplaints()
    .then((count) => { if (count) console.log(`Escalated ${count} overdue campus request(s).`); })
    .catch((error) => console.error(`Complaint escalation failed: ${error.message}`));
  await runEscalations();
  setInterval(runEscalations, 60 * 60 * 1000);
  createApp().listen(port, () => console.log(`Smart Campus API listening on http://localhost:${port}`));
} catch (error) {
  console.error(`API startup failed: ${error.message}`);
  process.exitCode = 1;
}
