import mongoose from 'mongoose';
import { ENVIRONMENTS } from './Project.js';

export const DEPLOYMENT_STATUSES = ['Pending', 'Running', 'Successful', 'Failed', 'Cancelled'];
export const SIMULATION_SCENARIOS = [
  'success',
  'validation_failure',
  'test_failure',
  'healthcheck_failure',
];

const deploymentSchema = new mongoose.Schema(
  {
    deploymentCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    configuration: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DeploymentConfiguration',
      default: null,
    },
    riskAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RiskAssessment',
      default: null,
    },
    version: {
      type: String,
      required: [true, 'Deployment version is required'],
      trim: true,
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Environment is required'],
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    status: {
      type: String,
      enum: DEPLOYMENT_STATUSES,
      default: 'Pending',
    },
    currentStage: {
      type: Number,
      min: 0,
      max: 6,
      default: 0,
    },
    scenario: {
      type: String,
      enum: SIMULATION_SCENARIOS,
      default: 'success',
    },
    failureReason: {
      type: String,
      default: null,
    },
    isSimulated: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

deploymentSchema.index({ project: 1, environment: 1, createdAt: -1 });
deploymentSchema.index({ status: 1, createdAt: -1 });
deploymentSchema.index({ triggeredBy: 1, createdAt: -1 });

const Deployment = mongoose.model('Deployment', deploymentSchema);
export default Deployment;
