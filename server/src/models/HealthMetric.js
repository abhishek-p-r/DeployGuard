import mongoose from 'mongoose';
import { ENVIRONMENTS } from './Project.js';

const serviceStatusSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    status: { type: String, enum: ['Operational', 'Degraded', 'Down'], required: true },
    latencyMs: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const healthMetricSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    environment: {
      type: String,
      enum: ENVIRONMENTS,
      default: 'Production',
    },
    cpuUtilization: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    memoryUtilization: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    uptimeSeconds: {
      type: Number,
      required: true,
      min: 0,
    },
    responseTimeMs: {
      type: Number,
      required: true,
      min: 0,
    },
    healthStatus: {
      type: String,
      enum: ['Healthy', 'Degraded', 'Unhealthy'],
      required: true,
    },
    services: {
      type: [serviceStatusSchema],
      default: [],
    },
    isSimulated: {
      type: Boolean,
      default: true,
      immutable: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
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

healthMetricSchema.index({ project: 1, environment: 1, recordedAt: -1 });
healthMetricSchema.index({ recordedAt: -1 });

const HealthMetric = mongoose.model('HealthMetric', healthMetricSchema);
export default HealthMetric;
