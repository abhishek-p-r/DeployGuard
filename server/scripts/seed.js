import { connectDB, disconnectDB } from '../src/config/db.js';
import {
  Deployment,
  DeploymentConfiguration,
  DeploymentStageLog,
  HealthMetric,
  Incident,
  Notification,
  Project,
  RiskAssessment,
  Rollback,
  User,
} from '../src/models/index.js';
import {
  createSimulatedDeployment,
  runDeploymentSimulation,
} from '../src/services/deploymentSimulatorService.js';
import { executeSimulatedRollback } from '../src/services/rollbackService.js';
import { evaluateDeploymentRisk } from '../src/services/riskScoringService.js';

async function seedDatabase() {
  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    DeploymentConfiguration.deleteMany({}),
    RiskAssessment.deleteMany({}),
    Deployment.deleteMany({}),
    DeploymentStageLog.deleteMany({}),
    Rollback.deleteMany({}),
    HealthMetric.deleteMany({}),
    Incident.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  // 1. Users: 1 Admin, 2 Developers
  const admin = await User.create({
    name: 'Jordan Patel',
    email: 'admin@deployguard.dev',
    password: 'Admin@1234',
    role: 'Admin',
    jobTitle: 'Platform Release Administrator',
    lastLoginAt: new Date(),
  });

  const devAlex = await User.create({
    name: 'Alex Rivera',
    email: 'alex@deployguard.dev',
    password: 'Dev@123456',
    role: 'Developer',
    jobTitle: 'Backend Software Engineer',
    lastLoginAt: new Date(),
  });

  const devPriya = await User.create({
    name: 'Priya Nair',
    email: 'priya@deployguard.dev',
    password: 'Dev@123456',
    role: 'Developer',
    jobTitle: 'Full-Stack Developer',
    lastLoginAt: new Date(),
  });

  // 2. Three Example Projects
  const projFinPay = await Project.create({
    name: 'FinPay Checkout API',
    description:
      'REST microservice handling simulated payment authorization, ledger verification, and webhook retries.',
    repositoryUrl: 'https://github.com/deployguard-demo/finpay-checkout-api',
    technology: 'Node.js / Express / MongoDB',
    environment: 'Production',
    status: 'Active',
    owner: devAlex._id,
    sharedWith: [devPriya._id],
  });

  const projCloudPulse = await Project.create({
    name: 'CloudPulse Analytics',
    description:
      'React and Vite real-time telemetry ingestion dashboard with scheduled aggregation pipelines.',
    repositoryUrl: 'https://github.com/deployguard-demo/cloudpulse-analytics',
    technology: 'React / Vite / Node.js',
    environment: 'Staging',
    status: 'Active',
    owner: devPriya._id,
  });

  const projEdgeAuth = await Project.create({
    name: 'EdgeAuth Identity Gateway',
    description:
      'JWT token verification and rate-limiting gateway protecting internal microservice APIs.',
    repositoryUrl: 'https://github.com/deployguard-demo/edgeauth-gateway',
    technology: 'MERN Stack / Helmet / JWT',
    environment: 'Production',
    status: 'Maintenance',
    owner: devAlex._id,
  });

  // 3. Deployment Configurations (low-risk verified + high-risk unverified)
  const cfgFinPayProd = await DeploymentConfiguration.create({
    name: 'FinPay Production Stable',
    project: projFinPay._id,
    version: '2.1.0',
    environment: 'Production',
    buildCommand: 'npm run build',
    testCommand: 'npm test',
    requiredEnvVars: ['PORT', 'MONGODB_URI', 'JWT_SECRET', 'PAYMENT_GATEWAY_KEY'],
    healthCheckEndpoint: '/api/ping',
    notes: 'Verified release with full regression suite and health probe.',
    isVerified: true,
    createdBy: devAlex._id,
  });

  const cfgFinPayRisky = await DeploymentConfiguration.create({
    name: 'FinPay Hotfix Draft',
    project: projFinPay._id,
    version: '2.2-hotfix',
    environment: 'Production',
    buildCommand: 'npm run build',
    testCommand: '',
    requiredEnvVars: [],
    healthCheckEndpoint: '',
    notes: '',
    isVerified: false,
    createdBy: devAlex._id,
  });

  const cfgPulseStaging = await DeploymentConfiguration.create({
    name: 'CloudPulse Staging Release',
    project: projCloudPulse._id,
    version: '1.4.0',
    environment: 'Staging',
    buildCommand: 'npm run build',
    testCommand: 'vitest run',
    requiredEnvVars: ['VITE_API_URL', 'PORT'],
    healthCheckEndpoint: '/healthz',
    notes: 'Staging build for chart performance verification.',
    isVerified: true,
    createdBy: devPriya._id,
  });

  const cfgEdgeProd = await DeploymentConfiguration.create({
    name: 'EdgeAuth Production Baseline',
    project: projEdgeAuth._id,
    version: '3.0.1',
    environment: 'Production',
    buildCommand: 'npm run build',
    testCommand: 'npm test',
    requiredEnvVars: ['PORT', 'JWT_SECRET', 'REDIS_URL'],
    healthCheckEndpoint: '/api/health',
    notes: 'Zero-downtime JWT key rotation support.',
    isVerified: true,
    createdBy: devAlex._id,
  });

  // 4. Low-Risk and High/Critical-Risk Assessments
  const lowEval = evaluateDeploymentRisk(cfgFinPayProd.toObject());
  await RiskAssessment.create({
    project: projFinPay._id,
    configuration: cfgFinPayProd._id,
    ...lowEval,
    assessedBy: devAlex._id,
  });

  const highEval = evaluateDeploymentRisk(cfgFinPayRisky.toObject());
  const criticalAssessment = await RiskAssessment.create({
    project: projFinPay._id,
    configuration: cfgFinPayRisky._id,
    ...highEval,
    assessedBy: devAlex._id,
  });

  await Notification.create({
    recipient: devAlex._id,
    type: 'critical_risk',
    title: `Critical Deployment Risk Detected (${criticalAssessment.score}/100)`,
    message: `${projFinPay.name} (${cfgFinPayRisky.name}) scored ${criticalAssessment.score}/100.`,
    relatedEntity: { kind: 'RiskAssessment', id: criticalAssessment._id },
    isRead: false,
  });

  // 5. Simulated Deployments (Successful & Failed with 6-stage logs)
  const dep1 = await createSimulatedDeployment({
    project: projFinPay,
    configurationId: cfgFinPayProd._id,
    version: '2.0.0',
    environment: 'Production',
    scenario: 'success',
    user: devAlex,
  });
  await runDeploymentSimulation(dep1._id, devAlex, 'success');

  const dep2 = await createSimulatedDeployment({
    project: projFinPay,
    configurationId: cfgFinPayProd._id,
    version: '2.1.0',
    environment: 'Production',
    scenario: 'success',
    user: devAlex,
  });
  await runDeploymentSimulation(dep2._id, devAlex, 'success');

  const dep3Failed = await createSimulatedDeployment({
    project: projFinPay,
    configurationId: cfgFinPayRisky._id,
    version: '2.2.0',
    environment: 'Production',
    scenario: 'healthcheck_failure',
    user: devAlex,
  });
  await runDeploymentSimulation(dep3Failed._id, devAlex, 'healthcheck_failure');

  const dep4Pulse = await createSimulatedDeployment({
    project: projCloudPulse,
    configurationId: cfgPulseStaging._id,
    version: '1.4.0',
    environment: 'Staging',
    scenario: 'success',
    user: devPriya,
  });
  await runDeploymentSimulation(dep4Pulse._id, devPriya, 'success');

  const dep5EdgeFail = await createSimulatedDeployment({
    project: projEdgeAuth,
    configurationId: cfgEdgeProd._id,
    version: '3.0.2',
    environment: 'Production',
    scenario: 'test_failure',
    user: devAlex,
  });
  await runDeploymentSimulation(dep5EdgeFail._id, devAlex, 'test_failure');

  // 6. Simulated Rollback Record (FinPay Production back from failed 2.2.0 -> stable 2.1.0)
  const refreshedFinPay = await Project.findById(projFinPay._id);
  await executeSimulatedRollback({
    project: refreshedFinPay,
    environment: 'Production',
    targetDeploymentId: dep2._id,
    reason: 'v2.2.0 failed simulated readiness probe (HTTP 503); reverted to stable v2.1.0.',
    user: devAlex,
  });

  // 7. Historical Simulated Health Metrics
  const now = Date.now();
  const healthSeries = [
    { offsetMin: 120, cpu: 29, mem: 42, lat: 36, status: 'Healthy' },
    { offsetMin: 90, cpu: 33, mem: 45, lat: 41, status: 'Healthy' },
    { offsetMin: 60, cpu: 41, mem: 51, lat: 54, status: 'Healthy' },
    { offsetMin: 30, cpu: 78, mem: 76, lat: 380, status: 'Degraded' },
    { offsetMin: 10, cpu: 32, mem: 46, lat: 39, status: 'Healthy' },
  ];

  await HealthMetric.insertMany(
    healthSeries.map((pt) => ({
      project: projFinPay._id,
      environment: 'Production',
      cpuUtilization: pt.cpu,
      memoryUtilization: pt.mem,
      uptimeSeconds: 259200 - pt.offsetMin * 60,
      responseTimeMs: pt.lat,
      healthStatus: pt.status,
      services: [
        { name: 'API Gateway', status: 'Operational', latencyMs: 18 },
        {
          name: 'Pipeline Simulator Worker',
          status: pt.status === 'Degraded' ? 'Degraded' : 'Operational',
          latencyMs: pt.lat,
        },
        { name: 'MongoDB Storage Cluster', status: 'Operational', latencyMs: 12 },
      ],
      isSimulated: true,
      recordedAt: new Date(now - pt.offsetMin * 60 * 1000),
    }))
  );

  // 8. Update one auto-created Incident to Investigating & Resolved for demonstration
  const incidents = await Incident.find().sort({ createdAt: 1 });
  if (incidents[0]) {
    incidents[0].status = 'Resolved';
    incidents[0].resolutionNotes = 'Rolled back FinPay Production to verified v2.1.0.';
    incidents[0].resolvedBy = devAlex._id;
    incidents[0].resolvedAt = new Date();
    await incidents[0].save();
  }
  if (incidents[1]) {
    incidents[1].status = 'Investigating';
    incidents[1].resolutionNotes = 'Reviewing EdgeAuth token expiry regression test failure.';
    await incidents[1].save();
  }

  // Ensure Admin also has a welcome notification
  await Notification.create({
    recipient: admin._id,
    type: 'deployment_success',
    title: 'Seed Data Initialized',
    message: 'Demo projects, risk assessments, simulated deployments, and rollbacks are ready.',
    isRead: false,
  });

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
