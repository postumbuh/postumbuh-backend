require('dotenv').config();
const app = require('./app');
const PORT = process.env.PORT || 3000;
if (!process.env.JWT_SECRET) console.warn('PERINGATAN: JWT_SECRET belum diisi');
app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`));
