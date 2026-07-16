import mongoose from 'mongoose';

const CONNECT_OPTIONS = {
  serverSelectionTimeoutMS: 15000,
  maxPoolSize: 10,
};

function encodePassword(password) {
  return encodeURIComponent(password);
}

function buildAtlasUri() {
  const user = process.env.MONGODB_USER?.trim();
  const password = process.env.MONGODB_PASSWORD?.trim();
  const host = process.env.MONGODB_HOST?.trim() || 'cluster0.veaespc.mongodb.net';
  const db = process.env.MONGODB_DB?.trim() || 'userbase';

  if (!user || !password) {
    return null;
  }

  return `mongodb+srv://${encodeURIComponent(user)}:${encodePassword(password)}@${host}/${db}?retryWrites=true&w=majority&appName=Cluster0`;
}

function isUsableUri(uri) {
  if (!uri?.trim()) return false;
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
  let uri = process.env.MONGO_URI?.trim();
  if (!isUsableUri(uri)) {
    uri = buildAtlasUri();
  }
  if (!uri) {
    throw new Error(
      'Missing MongoDB credentials. Set MONGODB_USER and MONGODB_PASSWORD in .env'
    );
  }
  return uri;
}

function explainConnectionError(err) {
  const msg = err.message || '';
  if (msg.includes('authentication failed') || msg.includes('bad auth')) {
    return 'MongoDB auth failed. Check MONGODB_USER and MONGODB_PASSWORD in .env (Atlas → Database Access).';
  }
  if (msg.includes('whitelist') || msg.includes('IP that isn')) {
    return 'MongoDB Atlas blocked this IP. In Atlas go to Network Access → Add IP Address → Allow Access from Anywhere (0.0.0.0/0) for development.';
  }
  if (msg.includes('ENOTFOUND') || msg.includes('querySrv')) {
    return 'MongoDB host not found. Check MONGODB_HOST in .env matches your Atlas cluster.';
  }
  return msg;
}

let cached = global.mongoose;
if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectDatabase() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const uri = getUri();
    cached.promise = mongoose
      .connect(uri, CONNECT_OPTIONS)
      .then((m) => {
        console.log(`✅ MongoDB connected (${mongoose.connection.name})`);
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        const friendly = explainConnectionError(err);
        console.error('❌', friendly);
        throw new Error(friendly);
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
