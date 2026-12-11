import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'GROUP_CREATED',
  'MEMBER_JOINED',
  'EXPENSE_ADDED',
  'EXPENSE_UPDATED',
  'EXPENSE_DELETED',
  'SETTLEMENT_RECORDED',
];

const activitySchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group reference is required'],
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Actor is required'],
    },
    action: {
      type: String,
      enum: {
        values: ACTIVITY_ACTIONS,
        message: 'Invalid activity action',
      },
      required: [true, 'Activity action is required'],
    },
    entityType: {
      type: String,
      enum: ['Group', 'Expense', 'Settlement'],
      required: [true, 'Entity type is required'],
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Entity ID is required'],
    },
    summary: {
      type: String,
      required: [true, 'Activity summary is required'],
      trim: true,
      maxlength: [240, 'Summary cannot exceed 240 characters'],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

activitySchema.index({ group: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
