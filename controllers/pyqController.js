import fs from 'fs';
import path from 'path';
import Pyq from '../models/Pyq.js';
import { getUploadSearchPaths } from '../config/paths.js';

const validSemesters = new Set(['1', '2', '3', '4', '5', '6', '7', '8']);
const validCourses = new Set(['btech', 'bca', 'bba', 'bpharma', 'dpharma', 'mba']);

const normalizeCourse = (value) => {
  const course = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return validCourses.has(course) ? course : '';
};

const getPyqTitle = ({ rawTitle, uploadedFile, branch, semester, year }) => {
  if (rawTitle) {
    return rawTitle;
  }

  const uploadedFileName = typeof uploadedFile?.originalname === 'string'
    ? path.parse(uploadedFile.originalname).name.trim()
    : '';

  if (uploadedFileName) {
    return uploadedFileName;
  }

  return `${branch} Sem ${semester} PYQ ${year}`;
};

const deleteStoredFile = (fileName) => {
  if (!fileName) return;

  getUploadSearchPaths().forEach((uploadsPath) => {
    const filePath = path.join(uploadsPath, fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  });
};

export const getPyqs = async (req, res) => {
  try {
    const course = normalizeCourse(req.query?.course);
    const query = course
      ? course === 'btech'
        ? {
            $or: [
              { course: 'btech' },
              { course: { $exists: false } },
            ],
          }
        : { course }
      : {};
    const pyqs = await Pyq.find(query).sort({ year: -1, semester: -1, branch: 1, updatedAt: -1, createdAt: -1 });
    return res.json(pyqs);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch previous year questions', error: error.message });
  }
};

export const createPyq = async (req, res) => {
  try {
    const year = typeof req.body?.year === 'string' ? req.body.year.trim() : '';
    const rawCourse = typeof req.body?.course === 'string' ? req.body.course.trim() : '';
    const course = normalizeCourse(rawCourse) || 'btech';
    const branch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const semester = typeof req.body?.semester === 'string' ? req.body.semester.trim() : '';
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const uploadedFile = req.file;

    if (!year) {
      return res.status(400).json({ message: 'Please select a year for the PYQ upload.' });
    }

    if (rawCourse && !normalizeCourse(rawCourse)) {
      return res.status(400).json({ message: 'Please select a valid course for the PYQ upload.' });
    }

    if (!branch) {
      return res.status(400).json({ message: 'Please select a branch for the PYQ upload.' });
    }

    if (!validSemesters.has(semester)) {
      return res.status(400).json({ message: 'Please select a valid semester for the PYQ upload.' });
    }

    if (!uploadedFile && !url) {
      return res.status(400).json({ message: 'Please upload a file or provide a document link for the PYQ.' });
    }

    const title = getPyqTitle({ rawTitle, uploadedFile, branch, semester, year });

    const pyq = await Pyq.create({
      year,
      course,
      branch,
      semester,
      title,
      url: uploadedFile ? `/api/uploads/${uploadedFile.filename}` : url,
      fileName: uploadedFile?.filename || '',
      originalFileName: uploadedFile?.originalname || '',
      uploadedBy: req.user?.id,
    });

    return res.status(201).json(pyq);
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: 'A legacy database index is blocking this PYQ upload. Restart the backend once and try again.',
        error: error.message,
      });
    }

    return res.status(500).json({ message: 'Unable to create previous year question upload', error: error.message });
  }
};

export const deletePyq = async (req, res) => {
  try {
    const pyq = await Pyq.findById(req.params.id);

    if (!pyq) {
      return res.status(404).json({ message: 'PYQ entry not found' });
    }

    deleteStoredFile(pyq.fileName);
    await Pyq.findByIdAndDelete(req.params.id);

    return res.json({ message: 'PYQ deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to delete PYQ', error: error.message });
  }
};
