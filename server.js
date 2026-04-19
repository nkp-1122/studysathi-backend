import fs from 'fs';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import connectDB from './config/db.js';
import { BACKEND_DIR, ensureUploadsDir, getFrontendDistDir, getFrontendIndexFile, getUploadSearchPaths } from './config/paths.js';
import authRoutes from './routes/authRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import pyqRoutes from './routes/pyqRoutes.js';
import vivaRoutes from './routes/vivaRoutes.js';

dotenv.config({ path: path.join(BACKEND_DIR, '.env') });

const app = express();
const allowedOrigins = String(process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const frontendIndexFile = getFrontendIndexFile();
const hasFrontendBuild = fs.existsSync(frontendIndexFile);

app.disable('x-powered-by');
app.use(
  cors({
    origin: allowedOrigins.length ? allowedOrigins : true,
  })
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'StudySathi API' });
});

ensureUploadsDir();
getUploadSearchPaths().forEach((uploadsPath) => {
  app.use('/api/uploads', express.static(uploadsPath));
});
app.use('/api/auth', authRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/pyqs', pyqRoutes);
app.use('/api/vivas', vivaRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

if (hasFrontendBuild) {
  app.use(express.static(getFrontendDistDir()));

  // Serve the React app for every non-API route in production.
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      return next();
    }

    return res.sendFile(frontendIndexFile);
  });
} else {
  app.get('/', (_req, res) => {
    res.json({ message: 'StudySathi API is running' });
  });
}

app.use((error, _req, res, _next) => {
  res.status(400).json({ message: error.message || 'Request failed' });
});

const validateProductionEnv = () => {
  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  const missingEnvVars = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !String(process.env[key] || '').trim());

  if (missingEnvVars.length) {
    throw new Error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
  }
};

const PORT = Number(process.env.PORT || 5000);

validateProductionEnv();

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
