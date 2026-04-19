import mongoose from 'mongoose';
import Pyq from '../models/Pyq.js';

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

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/studysathi';
  await mongoose.connect(mongoUri);
  await dropLegacyPyqIndexes();
  await Pyq.syncIndexes();
  console.log('MongoDB connected');
};

export default connectDB;
