import mongoose from 'mongoose';
import Pyq from '../models/Pyq.js';

let connectionPromise;
let indexesSynced = false;

const dropLegacyPyqIndexes = async () => {
  const existingIndexes = await Pyq.collection.indexes().catch((error) => {
    if (error?.codeName === 'NamespaceNotFound') {
      return [];
    }

    throw error;
  });

  const legacyIndexNames = existingIndexes
    .filter((index) => {
      if (!index?.unique || index.name === '_id_') {
        return false;
      }

      const keyEntries = Object.entries(index.key || {});
      return keyEntries.some(([field]) => field === 'year' || field === 'branch' || field === 'semester');
    })
    .map((index) => index.name);

  for (const indexName of legacyIndexNames) {
    await Pyq.collection.dropIndex(indexName).catch((error) => {
      if (error?.codeName === 'IndexNotFound') {
        return;
      }

      throw error;
    });
  }
};

const syncPyqIndexes = async () => {
  if (indexesSynced) {
    return;
  }

  await dropLegacyPyqIndexes();
  await Pyq.syncIndexes();
  indexesSynced = true;
};

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/studysathi';

  if (mongoose.connection.readyState === 1) {
    await syncPyqIndexes();
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(mongoUri)
    .then(async () => {
      await syncPyqIndexes();
      console.log('MongoDB connected');
      return mongoose.connection;
    })
    .catch((error) => {
      connectionPromise = null;
      throw error;
    });

  return connectionPromise;
};

export default connectDB;
