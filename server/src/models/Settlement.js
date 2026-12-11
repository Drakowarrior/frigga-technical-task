import mongoose from 'mongoose';

const settlementSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group reference is required'],
    },
    from: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Payer (from) is required'],
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient (to) is required'],
      validate: {
        validator(toUserId) {
          return !this.from || String(toUserId) !== String(this.from);
        },
        message: 'Cannot record a settlement with yourself',
      },
    },
    amount: {
      type: Number,
      required: [true, 'Settlement amount in paise is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 1,
        message: 'Settlement amount must be a positive integer in paise',
      },
    },
    date: {
      type: Date,
      required: [true, 'Settlement date is required'],
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Note cannot exceed 200 characters'],
      default: '',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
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

settlementSchema.index({ group: 1, date: -1 });

export const Settlement = mongoose.model('Settlement', settlementSchema);
