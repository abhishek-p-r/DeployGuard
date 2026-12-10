import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB successfully');

    app.listen(env.port, () => {
      console.log(`DeployGuard server listening on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start DeployGuard server:', error.message);
    process.exit(1);
  }
}

startServer();
