import express from 'express';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

import userRoutes from './routes/userroutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5500;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('❌ Add MONGO_URI to your .env file (Atlas → Connect → Drivers)');
  process.exit(1);
}

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'views')));
app.get('/', (req, res) => res.redirect('/index.html'));
app.use('/users', userRoutes);

mongoose
  .connect(MONGO_URI, { serverSelectionTimeoutMS: 15000 })
  .then(() => {
    console.log('✅ MongoDB Atlas connected');
    app.listen(PORT, () => {
      console.log(`🚀 http://localhost:${PORT}/index.html`);
    });
  })
  .catch((err) => {
    const msg = err.message || '';
    if (msg.includes('whitelist') || msg.includes('IP that isn')) {
      console.error('❌ Atlas blocked your IP → Network Access → Add IP Address → Allow 0.0.0.0/0');
    } else if (msg.includes('auth')) {
      console.error('❌ Wrong password → check MONGO_URI in .env (Atlas → Database Access)');
    } else if (msg.includes('ETIMEOUT') || msg.includes('queryTxt')) {
      console.error('❌ Cannot reach Atlas (DNS/network timeout). Check internet, disable VPN, or try another network.');
    } else {
      console.error('❌ MongoDB error:', msg);
    }
    process.exit(1);
  });
