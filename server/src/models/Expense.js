import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Groceries',
  'Wifi',
  'Chai & Snacks',
  'Utilities',
  'Travel',
  'Dining Out',
  'Other',
];

export const SPLIT_TYPES = ['equal', 'exact', 'percentage'];

const splitItemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Split user is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Split amount in paise is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 0,
        message: 'Split amount must be a non-negative integer (paise)',
      },
    },
    percentage: {
      type: Number,
      min: [0, 'Percentage cannot be negative'],
      max: [100, 'Percentage cannot exceed 100'],
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: [true, 'Group reference is required'],
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount in paise is required'],
      validate: {
        validator: (val) => Number.isInteger(val) && val >= 1,
        message: 'Amount must be a positive integer in paise',
      },
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Payer is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator is required'],
    },
    category: {
      type: String,
      enum: {
        values: EXPENSE_CATEGORIES,
        message: 'Invalid expense category',
      },
      default: 'Other',
    },
    date: {
      type: Date,
      required: [true, 'Expense date is required'],
      default: Date.now,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [300, 'Note cannot exceed 300 characters'],
      default: '',
    },
    splitType: {
      type: String,
      enum: {
        values: SPLIT_TYPES,
        message: 'Split type must be equal, exact, or percentage',
      },
      required: [true, 'Split type is required'],
      default: 'equal',
    },
    splits: {
      type: [splitItemSchema],
      validate: {
        validator(splits) {
          if (!Array.isArray(splits) || splits.length === 0) {
            return false;
          }
          const totalSplit = splits.reduce((sum, item) => sum + item.amount, 0);
          return totalSplit === this.amount;
        },
        message: 'Split amounts must be non-empty and add up to the total expense amount',
      },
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

expenseSchema.index({ group: 1, date: -1 });
expenseSchema.index({ group: 1, category: 1 });

export const Expense = mongoose.model('Expense', expenseSchema);
