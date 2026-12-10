import mongoose from 'mongoose';
import { ENVIRONMENTS } from './Project.js';

export const RISK_CATEGORIES = ['Low Risk', 'Moderate Risk', 'High Risk', 'Critical Risk'];
export const ISSUE_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

const riskIssueSchema = new mongoose.Schema(
  {
    ruleId: { type: String, required: true },
    title: { type: String, required: true },
    severity: { type: String, enum: ISSUE_SEVERITIES, required: true },
    points: { type: Number, required: true, min: 0 },
    whyItMatters: { type: String, required: true },
    recommendedAction: { type: String, required: true },
  },
  { _id: false }
);

const riskAssessmentSchema = new mongoose.Schema(
  {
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
    configurationSnapshot: {
      name: { type: String, default: '' },
      version: { type: String, default: '' },
      environment: { type: String, enum: ENVIRONMENTS, required: true },
      buildCommand: { type: String, default: '' },
      testCommand: { type: String, default: '' },
      requiredEnvVars: { type: [String], default: [] },
      healthCheckEndpoint: { type: String, default: '' },
      isVerified: { type: Boolean, default: false },
      notes: { type: String, default: '' },
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    category: {
      type: String,
      enum: RISK_CATEGORIES,
      required: true,
    },
    policyAllowed: {
      type: Boolean,
      required: true,
    },
    policyReason: {
      type: String,
      required: true,
    },
    issues: {
      type: [riskIssueSchema],
      default: [],
    },
    passedChecks: {
      type: [
        {
          ruleId: { type: String, required: true },
          title: { type: String, required: true },
        },
      ],
      default: [],
    },
    assessedBy: {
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

riskAssessmentSchema.index({ project: 1, createdAt: -1 });
riskAssessmentSchema.index({ assessedBy: 1, createdAt: -1 });
riskAssessmentSchema.index({ category: 1, createdAt: -1 });

const RiskAssessment = mongoose.model('RiskAssessment', riskAssessmentSchema);
export default RiskAssessment;
