import Viva from '../models/Viva.js';

export const getVivas = async (_req, res) => {
  try {
    const vivas = await Viva.find().sort({ createdAt: -1 });
    return res.json(vivas);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to fetch viva questions', error: error.message });
  }
};

export const createViva = async (req, res) => {
  try {
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim() : '';
    const branch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const semester = typeof req.body?.semester === 'string' ? req.body.semester.trim() : '';

    const missingFields = [];
    if (!subject) missingFields.push('subject');
    if (!question) missingFields.push('question');
    if (!answer) missingFields.push('answer');
    if (!branch) missingFields.push('branch');
    if (!semester) missingFields.push('semester');

    if (missingFields.length) {
      return res.status(400).json({
        message: `Please fill all required viva fields: ${missingFields.join(', ')}`,
      });
    }

    const viva = await Viva.create({
      subject,
      question,
      answer,
      branch,
      semester,
      uploadedBy: req.user?.id,
    });

    return res.status(201).json(viva);
  } catch (error) {
    return res.status(500).json({ message: 'Unable to create viva question', error: error.message });
  }
};

export const deleteViva = async (req, res) => {
  try {
    const viva = await Viva.findById(req.params.id);

    if (!viva) {
      return res.status(404).json({ message: 'Viva question not found' });
    }

    await Viva.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Viva question deleted successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Unable to delete viva question', error: error.message });
  }
};
