import fs from 'fs';
import path from 'path';
import Note from '../models/Note.js';
import { getUploadSearchPaths } from '../config/paths.js';

const validYears = new Set(['1', '2', '3', '4']);
const validSemesters = new Set(['1', '2', '3', '4', '5', '6', '7', '8']);
const validCourses = new Set(['btech', 'bca', 'bba', 'bpharma', 'dpharma', 'mba']);
const semesterYearMap = {
  '1': '1',
  '2': '1',
  '3': '2',
  '4': '2',
  '5': '3',
  '6': '3',
  '7': '4',
  '8': '4',
};
const courseYearMap = {
  btech: ['1', '2', '3', '4'],
  bca: ['1', '2', '3'],
  bba: ['1', '2', '3'],
  bpharma: ['1', '2', '3', '4'],
  dpharma: ['1', '2'],
  mba: ['1', '2'],
};

const normalizeSection = (value) => {
  const section = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return ['notes', 'syllabus', 'quantum'].includes(section) ? section : '';
};

const normalizeCourse = (value) => {
  const course = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return validCourses.has(course) ? course : '';
};

export const getNotes = async (req, res) => {
  try {
    const section = normalizeSection(req.query?.section);
    const course = normalizeCourse(req.query?.course);
    const conditions = [];

    if (section) {
      conditions.push({
        $or: [
          { section },
          ...(section === 'notes' ? [{ section: { $exists: false } }] : []),
        ],
      });
    }

    if (course) {
      conditions.push(
        course === 'btech'
          ? {
              $or: [
                { course: 'btech' },
                { course: { $exists: false } },
              ],
            }
          : { course }
      );
    }

    const query = !conditions.length
      ? {}
      : conditions.length === 1
        ? conditions[0]
        : { $and: conditions };

    const notes = await Note.find(query).sort({ createdAt: -1 });
    return res.json(notes);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch notes', error: error.message });
  }
};

export const createNote = async (req, res) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const branch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const rawCourse = typeof req.body?.course === 'string' ? req.body.course.trim() : '';
    const course = normalizeCourse(rawCourse) || 'btech';
    const year = typeof req.body?.year === 'string' ? req.body.year.trim() : '';
    const semester = typeof req.body?.semester === 'string' ? req.body.semester.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const section = normalizeSection(req.body?.section) || 'notes';
    const uploadedFile = req.file;
    const missingFields = [];

    if (!title) missingFields.push('title');
    if (!topic) missingFields.push('topic');
    if (!branch) missingFields.push('branch');
    if (!year) missingFields.push('year');
    if (!semester) missingFields.push('semester');

    if (missingFields.length) {
      return res.status(400).json({
        message: `Please fill all required note fields: ${missingFields.join(', ')}`,
      });
    }

    if (!uploadedFile && !url) {
      return res.status(400).json({ message: 'Please upload a file or provide a document link' });
    }

    if (!validYears.has(year)) {
      return res.status(400).json({ message: 'Please select a valid year.' });
    }

    if (rawCourse && !normalizeCourse(rawCourse)) {
      return res.status(400).json({ message: 'Please select a valid course.' });
    }

    if (!courseYearMap[course]?.includes(year)) {
      return res.status(400).json({ message: 'Selected year is not available for this course.' });
    }

    if (!validSemesters.has(semester)) {
      return res.status(400).json({ message: 'Please select a valid semester.' });
    }

    if (semesterYearMap[semester] !== year) {
      return res.status(400).json({ message: 'Selected semester does not match the selected year.' });
    }

    const note = await Note.create({
      title,
      topic,
      branch,
      course,
      year,
      semester,
      section,
      url: uploadedFile ? `/api/uploads/${uploadedFile.filename}` : url,
      fileName: uploadedFile?.filename || '',
      originalFileName: uploadedFile?.originalname || '',
      uploadedBy: req.user?.id,
    });

    return res.status(201).json(note);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to create note', error: error.message });
  }
};

export const deleteNote = async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) {
      return res.status(404).json({ message: 'Note not found' });
    }

    if (note.fileName) {
      getUploadSearchPaths().forEach((uploadsPath) => {
        const absoluteFilePath = path.join(uploadsPath, note.fileName);

        if (fs.existsSync(absoluteFilePath)) {
          fs.unlinkSync(absoluteFilePath);
        }
      });
    }

    await Note.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to delete note', error: error.message });
  }
};
