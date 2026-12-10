import mongoose from 'mongoose';
import { ENVIRONMENTS } from './Project.js';

const ENV_VAR_NAME_REGEX = /^[A-Z][A-Z0-9_]{1,63}$/;

const deploymentConfigurationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Configuration name is required'],
      trim: true,
      minlength: [2, 'Configuration name must be at least 2 characters'],
      maxlength: [120, 'Configuration name cannot exceed 120 characters'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      maxlength: [40, 'Version cannot exceed 40 characters'],
    },
    environment: {
      type: String,
      enum: {
        values: ENVIRONMENTS,
        message: 'Environment must be Development, Testing, Staging, or Production',
      },
      required: [true, 'Environment is required'],
    },
    buildCommand: {
      type: String,
      trim: true,
      maxlength: [300, 'Build command cannot exceed 300 characters'],
      default: '',
    },
    testCommand: {
      type: String,
      trim: true,
      maxlength: [300, 'Test command cannot exceed 300 characters'],
      default: '',
    },
    requiredEnvVars: {
      type: [String],
      default: [],
      validate: {
        validator(vars) {
          return vars.every((v) => !v.includes('=') && ENV_VAR_NAME_REGEX.test(v));
        },
        message:
          'Only uppercase environment variable names (e.g. DATABASE_URL, JWT_SECRET) are allowed. Never store secret values.',
      },
    },
    healthCheckEndpoint: {
      type: String,
      trim: true,
      maxlength: [200, 'Health-check endpoint cannot exceed 200 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Deployment notes cannot exceed 2000 characters'],
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    createdBy: {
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

deploymentConfigurationSchema.index({ project: 1, environment: 1 });
deploymentConfigurationSchema.index({ createdBy: 1, createdAt: -1 });

const DeploymentConfiguration = mongoose.model(
  'DeploymentConfiguration',
  deploymentConfigurationSchema
);
export default DeploymentConfiguration;
