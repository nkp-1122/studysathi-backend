import express from 'express';
import { createViva, deleteViva, getVivas } from '../controllers/vivaController.js';
import protect, { adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getVivas);
router.post('/', protect, adminOnly, createViva);
router.delete('/:id', protect, adminOnly, deleteViva);

export default router;
