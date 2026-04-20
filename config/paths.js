import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVERLESS_UPLOADS_DIR = path.join('/tmp', 'studysathi-uploads');

export const BACKEND_DIR = path.resolve(__dirname, '..');
export const PROJECT_ROOT = path.resolve(BACKEND_DIR, '..');
export const isServerlessRuntime = () => Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);

export const getUploadsDir = () => {
  const configuredDir = String(process.env.UPLOAD_DIR || '').trim();

  if (!configuredDir) {
    if (isServerlessRuntime()) {
      return SERVERLESS_UPLOADS_DIR;
    }

    return path.join(BACKEND_DIR, 'uploads');
  }

  const resolvedPath = path.isAbsolute(configuredDir)
    ? configuredDir
    : path.resolve(PROJECT_ROOT, configuredDir);

  if (isServerlessRuntime() && !path.normalize(resolvedPath).startsWith(path.normalize('/tmp'))) {
    return SERVERLESS_UPLOADS_DIR;
  }

  return resolvedPath;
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
