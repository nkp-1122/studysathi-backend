import express from 'express';
import { createPyq, deletePyq, getPyqs } from '../controllers/pyqController.js';
import protect, { adminOnly } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getPyqs);
router.post('/', protect, adminOnly, upload.single('file'), createPyq);
router.delete('/:id', protect, adminOnly, deletePyq);

export default router;
