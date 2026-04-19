import express from 'express';
import { createNote, deleteNote, getNotes } from '../controllers/noteController.js';
import protect, { adminOnly } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getNotes);
router.post('/', protect, adminOnly, upload.single('file'), createNote);
router.delete('/:id', protect, adminOnly, deleteNote);

export default router;
