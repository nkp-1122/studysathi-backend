import multer from 'multer';
import path from 'path';
import { ensureUploadsDir } from '../config/paths.js';

const getSafeFileName = (fileName) => fileName.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9._-]/g, '');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, ensureUploadsDir());
  },
  filename: (_req, file, cb) => {
    const safeName = getSafeFileName(file.originalname);
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.txt', '.html', '.htm'];

const fileFilter = (_req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  if (allowedExtensions.includes(extension)) {
    cb(null, true);
    return;
  }

  cb(new Error('Only PDF, DOC, DOCX, PPT, PPTX, TXT, and HTML files are allowed.'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

export default upload;
