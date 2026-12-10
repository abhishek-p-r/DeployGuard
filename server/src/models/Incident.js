import mongoose from 'mongoose';

export const INCIDENT_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const INCIDENT_STATUSES = ['Open', 'Investigating', 'Resolved', 'Closed'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Incident title is required'],
      trim: true,
      minlength: [3, 'Incident title must be at least 3 characters'],
      maxlength: [160, 'Incident title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required'],
      trim: true,
      maxlength: [2000, 'Incident description cannot exceed 2000 characters'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: [true, 'Project reference is required'],
    },
    deployment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deployment',
      default: null,
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      default: 'High',
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'Open',
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters'],
      default: '',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    resolvedAt: {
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

incidentSchema.index({ project: 1, status: 1 });
incidentSchema.index({ severity: 1, createdAt: -1 });
incidentSchema.index({ deployment: 1 });

const Incident = mongoose.model('Incident', incidentSchema);
export default Incident;
