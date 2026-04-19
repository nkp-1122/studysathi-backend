import mongoose from 'mongoose';

const semesterValues = ['1', '2', '3', '4', '5', '6', '7', '8'];

const pyqSchema = new mongoose.Schema(
  {
    year: {
      type: String,
      required: true,
      trim: true,
    },
    course: {
      type: String,
      enum: ['btech', 'bca', 'bba', 'bpharma', 'dpharma', 'mba'],
      default: 'btech',
      trim: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
      default: 'CSE',
    },
    semester: {
      type: String,
      required: true,
      trim: true,
      enum: semesterValues,
      default: '1',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      default: '#',
      trim: true,
    },
    fileName: {
      type: String,
      default: '',
      trim: true,
    },
    originalFileName: {
      type: String,
      default: '',
      trim: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

pyqSchema.index({ year: 1, branch: 1, semester: 1, createdAt: -1 });

const Pyq = mongoose.model('Pyq', pyqSchema);

export default Pyq;
