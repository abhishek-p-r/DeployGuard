import mongoose from 'mongoose';

export const PIPELINE_STAGES = [
  'Configuration validation',
  'Build simulation',
  'Test simulation',
  'Security/configuration checks',
  'Deployment simulation',
  'Health-check simulation',
];

export const STAGE_STATUSES = ['Pending', 'Running', 'Successful', 'Failed', 'Skipped', 'Cancelled'];

const logEntrySchema = new mongoose.Schema(
  {
    timestamp: { type: Date, default: Date.now },
    level: { type: String, enum: ['INFO', 'WARN', 'ERROR', 'SUCCESS'], default: 'INFO' },
    message: { type: String, required: true },
  },
  { _id: false }
);

const deploymentStageLogSchema = new mongoose.Schema(
  {
    deployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      required: true,
    },
    stageOrder: {
      type: Number,
      required: true,
      min: 1,
      max: 6,
    },
    stageName: {
      type: String,
      enum: PIPELINE_STAGES,
      required: true,
    },
    status: {
      type: String,
      enum: STAGE_STATUSES,
      default: 'Pending',
    },
    logs: {
      type: [logEntrySchema],
      default: [],
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

deploymentStageLogSchema.index({ deployment: 1, stageOrder: 1 }, { unique: true });

const DeploymentStageLog = mongoose.model('DeploymentStageLog', deploymentStageLogSchema);
export default DeploymentStageLog;
