import mongoose from 'mongoose';

export const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];
export const PROJECT_STATUSES = ['Active', 'Maintenance', 'Archived'];

const environmentConfigSchema = new mongoose.Schema(
  {
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: true,
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    currentVersion: {
      type: String,
      trim: true,
      default: null,
    },
    lastDeployedAt: {
      type: Date,
      default: null,
    },
    autoRollbackEnabled: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [2, 'Project name must be at least 2 characters'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      minlength: [5, 'Project description must be at least 5 characters'],
      maxlength: [1000, 'Project description cannot exceed 1000 characters'],
    },
    repositoryUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator(value) {
          if (!value) return true;
          return /^https?:\/\/.+/.test(value);
        },
        message: 'Repository URL must start with http:// or https://',
      },
    },
    technology: {
      type: String,
      required: [true, 'Technology stack is required'],
      trim: true,
      maxlength: [80, 'Technology cannot exceed 80 characters'],
    },
    environment: {
      type: String,
      enum: {
        values: ENVIRONMENTS,
        message: 'Environment must be Development, Testing, Staging, or Production',
      },
      default: 'Development',
    },
    configuredEnvironments: {
      type: [environmentConfigSchema],
      default: () =>
        ENVIRONMENTS.map((env) => ({
          environment: env,
          enabled: true,
          currentVersion: null,
          lastDeployedAt: null,
          autoRollbackEnabled: env === 'Production',
        })),
    },
    status: {
      type: String,
      enum: {
        values: PROJECT_STATUSES,
        message: 'Project status must be Active, Maintenance, or Archived',
      },
      default: 'Active',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project owner is required'],
    },
    sharedWith: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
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

projectSchema.index({ owner: 1, status: 1 });
projectSchema.index({ sharedWith: 1 });
projectSchema.index({ name: 'text', technology: 'text' });

const Project = mongoose.model('Project', projectSchema);
export default Project;
