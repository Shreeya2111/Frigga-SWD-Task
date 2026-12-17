const mongoose = require('mongoose');

const SEVERITIES = ['low', 'medium', 'high'];

// Order matters: a bug moves through these one step at a time
const STATUSES = ['Open', 'Investigating', 'Fixed', 'Verified'];

const bugSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'title is required'], trim: true },
    description: { type: String, required: [true, 'description is required'], trim: true },
    errorMessage: { type: String, trim: true, default: '' },
    severity: {
      type: String,
      // required also stops an update from setting it to null
      required: [true, 'severity is required'],
      enum: { values: SEVERITIES, message: `severity must be one of: ${SEVERITIES.join(', ')}` },
      default: 'medium',
    },
    status: {
      type: String,
      required: [true, 'status is required'],
      enum: { values: STATUSES, message: `status must be one of: ${STATUSES.join(', ')}` },
      default: 'Open',
    },
    rootCause: { type: String, trim: true, default: '' },
    fixNote: { type: String, trim: true, default: '' },
    testNote: { type: String, trim: true, default: '' },
    fixedAt: { type: Date, default: null },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
    optimisticConcurrency: true, // rejects a save if someone else changed the bug first
  }
);

// Notes that must be filled in for a given status. This runs on every save,
// so they also cannot be blanked later.
bugSchema.pre('validate', function () {
  const isFixed = this.status === 'Fixed' || this.status === 'Verified';

  if (isFixed && !this.rootCause) {
    this.invalidate('rootCause', `rootCause is required when status is ${this.status}`);
  }
  if (isFixed && !this.fixNote) {
    this.invalidate('fixNote', `fixNote is required when status is ${this.status}`);
  }
  if (this.status === 'Verified' && !this.testNote) {
    this.invalidate('testNote', 'testNote is required when status is Verified');
  }
});

const Bug = mongoose.model('Bug', bugSchema);

module.exports = { Bug, SEVERITIES, STATUSES };
