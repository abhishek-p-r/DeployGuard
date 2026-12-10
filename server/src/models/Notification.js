import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = [
  'deployment_success',
  'deployment_failure',
  'critical_risk',
  'rollback_completed',
  'incident_created',
  'incident_resolved',
];

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [140, 'Notification title cannot exceed 140 characters'],
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: [600, 'Notification message cannot exceed 600 characters'],
    },
    relatedEntity: {
      kind: {
        type: String,
        enum: ['Deployment', 'RiskAssessment', 'Rollback', 'Incident', 'Project', null],
        default: null,
      },
      id: {
        type: mongoose.Schema.Types.ObjectId,
        default: null,
      },
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: {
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

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
