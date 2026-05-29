import mongoose from 'mongoose';

function encodePassword(password) {
  return encodeURIComponent(password);
}

function buildAtlasUri() {
  const user = process.env.MONGODB_USER || 'pawankumar';
  const password = process.env.MONGODB_PASSWORD;
  const host = process.env.MONGODB_HOST || 'cluster0.veaespc.mongodb.net';
  const db = process.env.MONGODB_DB || 'userbase';

  if (!password?.trim()) {
    return null;
  }

  return `mongodb+srv://${user}:${encodePassword(password.trim())}@${host}/${db}?retryWrites=true&w=majority&appName=Cluster0`;
}

function isUsableUri(uri) {
  if (!uri) return false;
  const placeholders = [
    '<db_password>',
    'YOUR_REAL_PASSWORD_HERE',
    'YOUR_PASSWORD',
    'YOUR_ACTUAL_PASSWORD',
    'PASSWORD',
  ];
  return !placeholders.some((p) => uri.includes(p));
}

function getUri() {
  let uri = process.env.MONGO_URI;
  if (!isUsableUri(uri)) {
    uri = buildAtlasUri();
  }
  if (!uri) {
    throw new Error('Set MONGODB_PASSWORD or MONGO_URI in environment variables.');
  }
  return uri;
}

// Reuse connection across serverless invocations (required on Vercel)
let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = getUri();
    cached.promise = mongoose.connect(uri).then((m) => {
      console.log('✅ MongoDB connected');
      return m;
    });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
