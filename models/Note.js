import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    topic: {
      type: String,
      required: true,
    },
    branch: {
      type: String,
      required: true,
    },
    course: {
      type: String,
      enum: ['btech', 'bca', 'bba', 'bpharma', 'dpharma', 'mba'],
      default: 'btech',
      trim: true,
    },
    year: {
      type: String,
      required: true,
      default: '1',
    },
    semester: {
      type: String,
      required: true,
    },
    section: {
      type: String,
      enum: ['notes', 'syllabus', 'quantum'],
      default: 'notes',
    },
    url: {
      type: String,
      default: '#',
    },
    fileName: {
      type: String,
      default: '',
    },
    originalFileName: {
      type: String,
      default: '',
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

const Note = mongoose.model('Note', noteSchema);
export default Note;
