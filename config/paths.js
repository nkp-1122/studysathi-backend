import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const BACKEND_DIR = path.resolve(__dirname, '..');
export const PROJECT_ROOT = path.resolve(BACKEND_DIR, '..');

export const getUploadsDir = () => {
  const configuredDir = String(process.env.UPLOAD_DIR || '').trim();

  if (!configuredDir) {
    return path.join(BACKEND_DIR, 'uploads');
  }

  return path.isAbsolute(configuredDir)
    ? configuredDir
    : path.resolve(PROJECT_ROOT, configuredDir);
};

export const ensureUploadsDir = () => {
  const uploadsDir = getUploadsDir();
  fs.mkdirSync(uploadsDir, { recursive: true });
  return uploadsDir;
};

export const getUploadSearchPaths = () => {
  const candidatePaths = [
    getUploadsDir(),
    path.join(PROJECT_ROOT, 'uploads'),
    path.join(BACKEND_DIR, 'uploads'),
  ];

  return candidatePaths.filter(
    (candidatePath, index) =>
      candidatePath
      && candidatePaths.findIndex(
        (otherPath) => path.normalize(otherPath) === path.normalize(candidatePath)
      ) === index
  );
};

export const getFrontendDistDir = () => path.join(PROJECT_ROOT, 'frontend', 'dist');

export const getFrontendIndexFile = () => path.join(getFrontendDistDir(), 'index.html');
