
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const errorHandler = require('./middleware/error');
const { authenticate } = require('./middleware/auth');

const app = express();

app.use(helmet());
app.use(cors({
  origin: 'http://localhost:5173'
}));
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => res.json({ status: 'ok', service: 'Posyandu API' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/balita', authenticate, require('./routes/balita'));
app.use('/api/jadwal', authenticate, require('./routes/jadwal'));
app.use('/api/pemeriksaan-anak', authenticate, require('./routes/pemeriksaanAnak'));
app.use('/api/imunisasi', authenticate, require('./routes/imunisasi'));
app.use('/api/rekap', authenticate, require('./routes/rekap'));
app.use('/api/ibu', authenticate, require('./routes/ibu'));
app.use('/api/layanan', authenticate, require('./routes/layanan'));
app.use('/api/notifikasi', authenticate, require('./routes/notifikasi'));
app.use('/api/perangkat', authenticate, require('./routes/perangkat'));
app.use('/api/kehadiran', authenticate, require('./routes/kehadiran'));
app.use('/api/standar-who', authenticate, require('./routes/standarWho'));

app.use((req, res) => res.status(404).json({ status: 'error', message: 'Endpoint tidak ditemukan' }));
app.use(errorHandler);

module.exports = app;
