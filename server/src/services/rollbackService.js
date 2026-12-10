import mongoose from 'mongoose';
import { Deployment, Project, Rollback } from '../models/index.js';
import { ApiError } from '../utils/apiResponse.js';
import { createNotification } from './notificationService.js';

async function performAtomicUpdates({
  project,
  environment,
  targetDeployment,
  latestDeployment,
  fromVersion,
  reason,
  user,
  session = null,
}) {
  const opts = session ? { session } : {};

  const [rollback] = await Rollback.create(
    [
      {
        project: project._id,
        environment,
        fromDeployment: latestDeployment?._id || null,
        targetDeployment: targetDeployment._id,
        fromVersion,
        toVersion: targetDeployment.version,
        reason,
        status: 'Completed',
        isSimulated: true,
        initiatedBy: user._id,
      },
    ],
    opts
  );

  const envIdx = project.configuredEnvironments.findIndex(
    (entry) => entry.environment === environment
  );
  if (envIdx >= 0) {
    project.configuredEnvironments[envIdx].currentVersion = targetDeployment.version;
    project.configuredEnvironments[envIdx].lastDeployedAt = new Date();
  } else {
    project.configuredEnvironments.push({
      environment,
      enabled: true,
      currentVersion: targetDeployment.version,
      lastDeployedAt: new Date(),
      autoRollbackEnabled: environment === 'Production',
    });
  }

  await project.save(opts);
  return rollback;
}

export async function executeSimulatedRollback({
  project,
  environment,
  targetDeploymentId,
  reason,
  user,
}) {
  const targetDeployment = await Deployment.findOne({
    _id: targetDeploymentId,
    project: project._id,
  });

  if (!targetDeployment) {
    throw new ApiError(404, 'Target deployment was not found for this project.');
  }

  if (targetDeployment.status !== 'Successful') {
    throw new ApiError(
      400,
      `Rollback blocked: You can only roll back to a previously Successful deployment (target status is ${targetDeployment.status}).`
    );
  }

  if (targetDeployment.environment !== environment) {
    throw new ApiError(
      400,
      `Target deployment belongs to ${targetDeployment.environment}, not ${environment}.`
    );
  }

  const latestDeployment = await Deployment.findOne({
    project: project._id,
    environment,
  }).sort({ createdAt: -1 });

  const envConfig = project.configuredEnvironments.find(
    (entry) => entry.environment === environment
  );
  const fromVersion = envConfig?.currentVersion || latestDeployment?.version || 'None';

  let rollback;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      rollback = await performAtomicUpdates({
        project,
        environment,
        targetDeployment,
        latestDeployment,
        fromVersion,
        reason,
        user,
        session,
      });
    });
  } catch (err) {
    // Standalone MongoDB instances without replica set support throw code 20 / IllegalOperation
    const isNoReplicaSet =
      err?.code === 20 ||
      err?.codeName === 'IllegalOperation' ||
      /replica set/i.test(err?.message || '');

    if (!isNoReplicaSet) {
      throw err;
    }

    rollback = await performAtomicUpdates({
      project,
      environment,
      targetDeployment,
      latestDeployment,
      fromVersion,
      reason,
      user,
      session: null,
    });
  } finally {
    await session.endSession();
  }

  await createNotification({
    recipientId: user._id,
    type: 'rollback_completed',
    title: `Simulated Rollback Completed: ${project.name}`,
    message: `Rolled back ${environment} from v${fromVersion} to v${targetDeployment.version}.`,
    relatedEntity: { kind: 'Rollback', id: rollback._id },
  });

  return Rollback.findById(rollback._id)
    .populate('project', 'name')
    .populate('targetDeployment', 'deploymentCode version environment status')
    .populate('fromDeployment', 'deploymentCode version status')
    .populate('initiatedBy', 'name email');
}
