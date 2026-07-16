import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

import { connectDatabase } from './config/database.js';
import userRoutes from './routes/userroutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(async (req, res, next) => {
  try {
    await connectDatabase();
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.use(express.static(path.join(__dirname, 'views')));
app.get('/', (req, res) => res.redirect('/index.html'));
app.use('/users', userRoutes);

if (!process.env.VERCEL) {
  connectDatabase()
    .then(() => {
      const PORT = process.env.PORT || 5500;
      app.listen(PORT, () => {
        console.log(`🚀 Server running at http://localhost:${PORT}`);
        console.log(`   Open http://localhost:${PORT}/index.html`);
      });
    })
    .catch(() => process.exit(1));
}

export default app;
