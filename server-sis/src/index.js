import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { PrismaClient } from '@prisma/client';

import authRoutes from './routes/auth.js';
import studentRoutes from './routes/student.js';
import adminRoutes from './routes/admin.js';
import uploadRoutes from './routes/upload.js';
import nbaRoutes from './routes/nba.js';

export const prisma = new PrismaClient();

const app = express();
const PORT = process.env.PORT || 4001;
const NODE_ENV = process.env.NODE_ENV || 'development';

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(compression());
app.use(morgan(NODE_ENV === 'development' ? 'dev' : 'combined'));

// Accept any localhost origin in development for ease of use
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || NODE_ENV === 'development') return callback(null, true);
    const allowed = (process.env.CLIENT_URL || 'http://localhost:5173').split(',');
    allowed.push('http://localhost:5173','http://127.0.0.1:5173','http://localhost:3000');
    if (allowed.includes(origin)) return callback(null, true);
    callback(new Error('CORS: origin not allowed'));
  },
  credentials: true,
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization'],
}));

const limiter = rateLimit({ windowMs: 15*60*1000, max: 500, standardHeaders: true, legacyHeaders: false });
app.use('/api/', limiter);

const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 50, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many auth attempts. Wait 15 minutes.' } });

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static('uploads'));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/nba', nbaRoutes);

const healthHandler = async (req, res) => {
  try { await prisma.$queryRaw`SELECT 1`; res.json({ status:'ok', server:'SIS', db:'connected' }); }
  catch { res.status(503).json({ status:'error', server:'SIS', db:'disconnected' }); }
};
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('*', (req, res) => res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` }));

app.use((err, req, res, _next) => {
  console.error('SIS Error:', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

async function main() {
  try {
    await prisma.$connect();
    console.log('✅ SIS Database connected');
    app.listen(PORT, '0.0.0.0', () => console.log(`🚀 SIS → http://localhost:${PORT}`));
  } catch (err) {
    console.error('❌ SIS startup failed:', err.message);
    console.error('   → Check DATABASE_URL in server-sis/.env');
    process.exit(1);
  }
}
main();
process.on('SIGTERM', async () => { await prisma.$disconnect(); process.exit(0); });
process.on('SIGINT',  async () => { await prisma.$disconnect(); process.exit(0); });

process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]:', reason);
  process.exit(1);
});
process.on('uncaughtException', (err) => {
  console.error('[UncaughtException]:', err);
  process.exit(1);
});
