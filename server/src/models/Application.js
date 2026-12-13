const mongoose = require('mongoose');

const APPLICATION_STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [120, 'Company name cannot exceed 120 characters'],
    },
    role: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      maxlength: [120, 'Job role cannot exceed 120 characters'],
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: 'Status must be one of: Applied, Interview, Offer, Rejected',
      },
      default: 'Applied',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    jobLink: {
      type: String,
      trim: true,
      maxlength: [500, 'Job link cannot exceed 500 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot exceed 2000 characters'],
      default: '',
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

applicationSchema.index({ user: 1, status: 1 });
applicationSchema.index({ user: 1, appliedDate: -1, createdAt: -1 });

module.exports = mongoose.model('Application', applicationSchema);
module.exports.APPLICATION_STATUSES = APPLICATION_STATUSES;
