
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';

import auth from './routes/auth';
import destinations from './routes/destinations';
import providers from './routes/providers';
import trips from './routes/trips';
import reviews from './routes/reviews';
import notifications from './routes/notifications';
import bookings from './routes/bookings';
import admin from './routes/admin';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  }),
);

app.use(express.json());

// Serve uploaded destination photographs.
app.use(
  '/uploads',
  express.static(path.resolve(process.cwd(), 'uploads')),
);

app.get('/api/health', (_, res) =>
  res.json({ ok: true, service: 'EthioDawi360 API' }),
);

app.use('/api/auth', auth);
app.use('/api/destinations', destinations);
app.use('/api/providers', providers);
app.use('/api/trips', trips);
app.use('/api/reviews', reviews);
app.use('/api/notifications', notifications);
app.use('/api/bookings', bookings);
app.use('/api/admin', admin);

app.use((_, res) =>
  res.status(404).json({ message: 'Route not found' }),
);

app.listen(Number(process.env.PORT || 4000), () =>
  console.log(
    `API running on http://localhost:${process.env.PORT || 4000}`,
  ),
);
