import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

let memoryServer = null;
let connectionMode = 'disconnected';
const configDir = path.dirname(fileURLToPath(import.meta.url));

function findLocalMongoBinary() {
  const candidates = [
    process.env.MONGOMS_SYSTEM_BINARY,
    path.resolve(configDir, '../../node_modules/.cache/mongodb-memory-server/mongod.exe'),
    path.resolve(configDir, '../.cache/mongod.exe'),
  ].filter(Boolean);
  return candidates.find((candidate) => {
    try {
      return fs.existsSync(candidate);
    } catch {
      return false;
    }
  });
}

function safeUri(uri) {
  try {
    const parsed = new URL(uri);
    if (parsed.password) parsed.password = '***';
    return parsed.toString();
  } catch {
    return 'configured MongoDB URI';
  }
}

export async function connectDB() {
  const configuredUri = process.env.MONGODB_URI?.trim();

  if (configuredUri) {
    try {
      await mongoose.connect(configuredUri, { serverSelectionTimeoutMS: 4000 });
      connectionMode = 'mongodb';
      console.log(`[db] Connected to MongoDB (${safeUri(configuredUri)})`);
      return connectionMode;
    } catch (error) {
      console.warn(`[db] Could not reach MongoDB at ${safeUri(configuredUri)}: ${error.message}`);
      console.warn('[db] Starting the in-memory MongoDB fallback for local development...');
    }
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const systemBinary = findLocalMongoBinary();
  memoryServer = await MongoMemoryServer.create({
    instance: { dbName: 'drillora' },
    ...(systemBinary ? { binary: { systemBinary } } : {}),
  });
  const memoryUri = memoryServer.getUri('drillora');
  await mongoose.connect(memoryUri);
  connectionMode = 'memory';
  console.log('[db] In-memory MongoDB started. Data lives until the server stops.');
  console.log('[db] Set MONGODB_URI in .env to persist data in your own MongoDB.');
  return connectionMode;
}

export function getConnectionMode() {
  return connectionMode;
}

export function isDatabaseReady() {
  return mongoose.connection.readyState === 1;
}

export async function disconnectDB() {
  try {
    await mongoose.disconnect();
  } finally {
    if (memoryServer) {
      await memoryServer.stop();
      memoryServer = null;
    }
  }
}
