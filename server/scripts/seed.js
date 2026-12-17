import { connectDB, disconnectDB } from '../src/config/db.js';
import { seedDemoData } from '../src/services/seedService.js';

async function seedDatabase() {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  await seedDemoData({ reset: true });

  console.log('DeployGuard database seeded successfully!');
  console.log('Demo Accounts:');
  console.log('  Admin:     admin@deployguard.dev / Admin@1234');
  console.log('  Developer: alex@deployguard.dev  / Dev@123456');
  console.log('  Developer: priya@deployguard.dev / Dev@123456');
}

seedDatabase()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
