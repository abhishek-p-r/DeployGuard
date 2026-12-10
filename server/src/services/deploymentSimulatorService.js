import crypto from 'crypto';
import {
  Deployment,
  DeploymentConfiguration,
  DeploymentStageLog,
  HealthMetric,
  Incident,
  PIPELINE_STAGES,
  Project,
  RiskAssessment,
} from '../models/index.js';
import { ApiError } from '../utils/apiResponse.js';
import { createNotification } from './notificationService.js';
import { evaluateDeploymentRisk } from './riskScoringService.js';

function generateDeploymentCode() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `DEP-${datePart}-${randPart}`;
}

export async function createSimulatedDeployment({
  project,
  configurationId = null,
  version,
  environment,
  scenario = 'success',
  user,
}) {
  let configuration = null;
  let riskScore = 0;
  let riskAssessmentId = null;

  if (configurationId) {
    configuration = await DeploymentConfiguration.findOne({
      _id: configurationId,
      project: project._id,
    });
    if (!configuration) {
      throw new ApiError(404, 'Deployment configuration not found for this project.');
    }
  }

  const evaluation = evaluateDeploymentRisk(
    configuration
      ? {
          name: configuration.name,
          version: version || configuration.version,
          environment: environment || configuration.environment,
          buildCommand: configuration.buildCommand,
          testCommand: configuration.testCommand,
          requiredEnvVars: configuration.requiredEnvVars,
          healthCheckEndpoint: configuration.healthCheckEndpoint,
          notes: configuration.notes,
          isVerified: configuration.isVerified,
        }
      : {
          name: `${project.name} Ad-hoc Deployment`,
          version,
          environment,
          isVerified: false,
        }
  );

  const assessment = await RiskAssessment.create({
    project: project._id,
    configuration: configuration?._id || null,
    configurationSnapshot: evaluation.configurationSnapshot,
    score: evaluation.score,
    category: evaluation.category,
    policyAllowed: evaluation.policyAllowed,
    policyReason: evaluation.policyReason,
    issues: evaluation.issues,
    passedChecks: evaluation.passedChecks,
    assessedBy: user._id,
  });

  riskScore = assessment.score;
  riskAssessmentId = assessment._id;

  const deployment = await Deployment.create({
    deploymentCode: generateDeploymentCode(),
    project: project._id,
    configuration: configuration?._id || null,
    riskAssessment: riskAssessmentId,
    version: version || configuration?.version || '1.0.0',
    environment,
    riskScore,
    status: 'Pending',
    currentStage: 0,
    scenario,
    isSimulated: true,
    triggeredBy: user._id,
  });

  const stageDocs = PIPELINE_STAGES.map((stageName, index) => ({
    deployment: deployment._id,
    stageOrder: index + 1,
    stageName,
    status: 'Pending',
    logs: [
      {
        timestamp: new Date(),
        level: 'INFO',
        message: `[SIMULATED] Stage ${index + 1} (${stageName}) queued.`,
      },
    ],
  }));

  await DeploymentStageLog.insertMany(stageDocs);

  return deployment;
}

function buildStageLogsForSuccess(stageName, context) {
  const { projectName, version, environment, config } = context;
  switch (stageName) {
    case 'Configuration validation':
      return [
        { level: 'INFO', message: `[SIMULATED] Validating configuration for ${projectName} (${environment}).` },
        {
          level: 'INFO',
          message: `[SIMULATED] Declared env variable names: ${(config?.requiredEnvVars || []).join(', ') || 'none'}.`,
        },
        { level: 'SUCCESS', message: '[SIMULATED] Configuration validation passed.' },
      ];
    case 'Build simulation':
      return [
        {
          level: 'INFO',
          message: `[SIMULATED] Simulating build step (${config?.buildCommand || 'default artifact bundle'}) for v${version}...`,
        },
        { level: 'SUCCESS', message: `[SIMULATED] Artifact package v${version} compiled cleanly.` },
      ];
    case 'Test simulation':
      return [
        {
          level: 'INFO',
          message: `[SIMULATED] Running simulated test suite (${config?.testCommand || 'baseline checks'})...`,
        },
        { level: 'SUCCESS', message: '[SIMULATED] All simulated unit & integration assertions passed.' },
      ];
    case 'Security/configuration checks':
      return [
        { level: 'INFO', message: '[SIMULATED] Auditing secret hygiene and environment policies...' },
        { level: 'SUCCESS', message: '[SIMULATED] No plain-text secrets or policy violations detected.' },
      ];
    case 'Deployment simulation':
      return [
        {
          level: 'INFO',
          message: `[SIMULATED] Rolling out simulated release v${version} to ${environment} slot...`,
        },
        { level: 'SUCCESS', message: `[SIMULATED] Traffic shifted to simulated v${version} instance.` },
      ];
    case 'Health-check simulation':
      return [
        {
          level: 'INFO',
          message: `[SIMULATED] Probing ${config?.healthCheckEndpoint || '/api/ping'} (200 OK expected)...`,
        },
        { level: 'SUCCESS', message: '[SIMULATED] Simulated health check returned 200 OK (latency 42ms).' },
      ];
    default:
      return [{ level: 'INFO', message: '[SIMULATED] Stage completed.' }];
  }
}

export async function runDeploymentSimulation(deploymentId, user, overrideScenario = null) {
  const deployment = await Deployment.findById(deploymentId).populate('project').populate('configuration');
  if (!deployment) {
    throw new ApiError(404, 'Deployment not found.');
  }

  if (deployment.status === 'Cancelled') {
    throw new ApiError(400, 'Cancelled deployments cannot be simulated.');
  }
  if (deployment.status === 'Successful' || deployment.status === 'Failed') {
    throw new ApiError(400, `Deployment is already ${deployment.status}. Create a new deployment to run another simulation.`);
  }

  const effectiveScenario = overrideScenario || deployment.scenario || 'success';
  const hasMissingConfigFailure =
    effectiveScenario === 'validation_failure' ||
    (!deployment.configuration && effectiveScenario !== 'success');

  let failAtStageOrder = null;
  let failureReason = null;
  let failureLogMessage = null;

  if (hasMissingConfigFailure) {
    failAtStageOrder = 1;
    failureReason = 'Configuration validation failed: missing or incomplete deployment configuration.';
    failureLogMessage = '[SIMULATED] ERROR: Missing required deployment configuration or environment contract.';
  } else if (effectiveScenario === 'test_failure') {
    failAtStageOrder = 3;
    failureReason = 'Test simulation failed: simulated regression suite exited with 2 failing assertions.';
    failureLogMessage = '[SIMULATED] ERROR: 2 of 24 simulated test assertions failed in Test simulation.';
  } else if (effectiveScenario === 'healthcheck_failure') {
    failAtStageOrder = 6;
    failureReason = 'Health-check simulation failed: simulated readiness endpoint returned HTTP 503.';
    failureLogMessage = '[SIMULATED] ERROR: Simulated probe timed out / returned 503 Service Unavailable.';
  }

  const startedAt = new Date();
  deployment.status = 'Running';
  deployment.startedAt = startedAt;
  deployment.scenario = effectiveScenario;
  await deployment.save();

  const stageLogs = await DeploymentStageLog.find({ deployment: deployment._id }).sort({
    stageOrder: 1,
  });

  const context = {
    projectName: deployment.project?.name || 'Project',
    version: deployment.version,
    environment: deployment.environment,
    config: deployment.configuration,
  };

  let failed = false;

  for (const stage of stageLogs) {
    const stageStart = new Date();

    if (failed) {
      stage.status = 'Skipped';
      stage.logs.push({
        timestamp: stageStart,
        level: 'WARN',
        message: `[SIMULATED] Stage skipped because an earlier stage failed.`,
      });
      await stage.save();
      continue;
    }

    stage.status = 'Running';
    stage.startedAt = stageStart;
    deployment.currentStage = stage.stageOrder;

    if (failAtStageOrder === stage.stageOrder) {
      stage.status = 'Failed';
      stage.completedAt = new Date();
      stage.logs.push({
        timestamp: new Date(),
        level: 'ERROR',
        message: failureLogMessage,
      });
      await stage.save();
      failed = true;
    } else {
      const entries = buildStageLogsForSuccess(stage.stageName, context).map((entry) => ({
        timestamp: new Date(),
        ...entry,
      }));
      stage.logs.push(...entries);
      stage.status = 'Successful';
      stage.completedAt = new Date();
      await stage.save();
    }
  }

  deployment.completedAt = new Date();

  if (failed) {
    deployment.status = 'Failed';
    deployment.failureReason = failureReason;
    await deployment.save();

    // Auto-create linked Incident for failed deployment
    const incidentSeverity = deployment.environment === 'Production' ? 'Critical' : 'High';
    const incident = await Incident.create({
      title: `Simulated Deployment Failure: ${context.projectName} v${deployment.version}`,
      description: `${failureReason} (Deployment ${deployment.deploymentCode} in ${deployment.environment}).`,
      project: deployment.project._id,
      deployment: deployment._id,
      severity: incidentSeverity,
      status: 'Open',
      reportedBy: user._id,
    });

    // Record simulated degraded health metric
    await HealthMetric.create({
      project: deployment.project._id,
      environment: deployment.environment,
      cpuUtilization: 86,
      memoryUtilization: 82,
      uptimeSeconds: 120,
      responseTimeMs: 920,
      healthStatus: deployment.environment === 'Production' ? 'Unhealthy' : 'Degraded',
      services: [
        { name: 'API Gateway', status: 'Operational', latencyMs: 45 },
        { name: 'Application Worker', status: 'Degraded', latencyMs: 680 },
        { name: 'Database Pool', status: 'Operational', latencyMs: 28 },
      ],
      isSimulated: true,
      recordedAt: new Date(),
    });

    await Promise.all([
      createNotification({
        recipientId: user._id,
        type: 'deployment_failure',
        title: `Deployment Failed: ${context.projectName}`,
        message: `Simulated deployment ${deployment.deploymentCode} (v${deployment.version}) failed in ${deployment.environment}.`,
        relatedEntity: { kind: 'Deployment', id: deployment._id },
      }),
      createNotification({
        recipientId: user._id,
        type: 'incident_created',
        title: `Incident Opened (${incidentSeverity})`,
        message: `Auto-created incident for failed deployment ${deployment.deploymentCode}.`,
        relatedEntity: { kind: 'Incident', id: incident._id },
      }),
    ]);
  } else {
    deployment.status = 'Successful';
    deployment.failureReason = null;
    await deployment.save();

    // Update project's current deployed version for this environment
    const projectDoc = await Project.findById(deployment.project._id);
    if (projectDoc) {
      const envIndex = projectDoc.configuredEnvironments.findIndex(
        (e) => e.environment === deployment.environment
      );
      if (envIndex >= 0) {
        projectDoc.configuredEnvironments[envIndex].currentVersion = deployment.version;
        projectDoc.configuredEnvironments[envIndex].lastDeployedAt = deployment.completedAt;
      } else {
        projectDoc.configuredEnvironments.push({
          environment: deployment.environment,
          enabled: true,
          currentVersion: deployment.version,
          lastDeployedAt: deployment.completedAt,
          autoRollbackEnabled: deployment.environment === 'Production',
        });
      }
      await projectDoc.save();
    }

    await HealthMetric.create({
      project: deployment.project._id,
      environment: deployment.environment,
      cpuUtilization: 34,
      memoryUtilization: 48,
      uptimeSeconds: 86400,
      responseTimeMs: 42,
      healthStatus: 'Healthy',
      services: [
        { name: 'API Gateway', status: 'Operational', latencyMs: 18 },
        { name: 'Application Worker', status: 'Operational', latencyMs: 42 },
        { name: 'Database Pool', status: 'Operational', latencyMs: 12 },
      ],
      isSimulated: true,
      recordedAt: new Date(),
    });

    await createNotification({
      recipientId: user._id,
      type: 'deployment_success',
      title: `Deployment Succeeded: ${context.projectName}`,
      message: `Simulated deployment ${deployment.deploymentCode} (v${deployment.version}) succeeded in ${deployment.environment}.`,
      relatedEntity: { kind: 'Deployment', id: deployment._id },
    });
  }

  const populatedDeployment = await Deployment.findById(deployment._id)
    .populate('project', 'name environment')
    .populate('configuration', 'name version environment')
    .populate('riskAssessment', 'score category policyAllowed')
    .populate('triggeredBy', 'name email');

  const updatedStages = await DeploymentStageLog.find({ deployment: deployment._id }).sort({
    stageOrder: 1,
  });

  return { deployment: populatedDeployment, stageLogs: updatedStages };
}

export async function cancelSimulatedDeployment(deploymentId) {
  const deployment = await Deployment.findById(deploymentId);
  if (!deployment) {
    throw new ApiError(404, 'Deployment not found.');
  }

  if (!['Pending', 'Running'].includes(deployment.status)) {
    throw new ApiError(400, `Cannot cancel a deployment with status ${deployment.status}.`);
  }

  deployment.status = 'Cancelled';
  deployment.completedAt = new Date();
  deployment.failureReason = 'Cancelled by operator.';
  await deployment.save();

  await DeploymentStageLog.updateMany(
    { deployment: deployment._id, status: { $in: ['Pending', 'Running'] } },
    {
      $set: { status: 'Cancelled', completedAt: new Date() },
      $push: {
        logs: {
          timestamp: new Date(),
          level: 'WARN',
          message: '[SIMULATED] Stage cancelled by user.',
        },
      },
    }
  );

  const stageLogs = await DeploymentStageLog.find({ deployment: deployment._id }).sort({
    stageOrder: 1,
  });
  return { deployment, stageLogs };
}
