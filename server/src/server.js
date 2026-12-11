import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB successfully');

    app.listen(env.port, '0.0.0.0', () => {
      console.log(
        `DeployGuard server listening on http://0.0.0.0:${env.port} (${env.nodeEnv})`
      );
    });
  } catch (error) {
    console.error('Failed to start DeployGuard server:', error.message);
    process.exit(1);
  }
}

startServer();
