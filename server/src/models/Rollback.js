import mongoose from 'mongoose';
import { ENVIRONMENTS } from './Project.js';

const rollbackSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      required: [true, 'Environment is required'],
    },
    fromDeployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      default: null,
    },
    targetDeployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      required: [true, 'Target successful deployment is required'],
    },
    fromVersion: {
      type: String,
      trim: true,
      default: 'None',
    },
    toVersion: {
      type: String,
      required: [true, 'Target version is required'],
      trim: true,
    },
    reason: {
      type: String,
      required: [true, 'Rollback reason is required'],
      trim: true,
      minlength: [5, 'Rollback reason must be at least 5 characters'],
      maxlength: [500, 'Rollback reason cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['Completed', 'Failed'],
      default: 'Completed',
    },
    isSimulated: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    initiatedBy: {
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

rollbackSchema.index({ project: 1, createdAt: -1 });
rollbackSchema.index({ initiatedBy: 1, createdAt: -1 });

const Rollback = mongoose.model('Rollback', rollbackSchema);
export default Rollback;
