const express = require('express');
const cors = require('cors');
const path = require('path');
const Database = require('better-sqlite3');
const { Client } = require('@googlemaps/google-maps-services-js');

const app = express();
const PORT = 3000;
const GOOGLE_API_KEY = 'AIzaSyBz5KfVpfZ7BjogqnmMfSCqZ9aVN6kUkFw';

// Cliente de Google Maps
const mapsClient = new Client({});

// Base de datos
const db = new Database('javify.db');
db.exec(`
  CREATE TABLE IF NOT EXISTS valoraciones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre TEXT NOT NULL,
    estrellas INTEGER NOT NULL,
    comentario TEXT,
    fecha DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ruta: guardar valoración
app.post('/valoracion', (req, res) => {
  const { nombre, estrellas, comentario } = req.body;
  const stmt = db.prepare('INSERT INTO valoraciones (nombre, estrellas, comentario) VALUES (?, ?, ?)');
  stmt.run(nombre, estrellas, comentario);
  res.json({ ok: true });
});

// Ruta: obtener valoraciones
app.get('/valoraciones', (req, res) => {
  const valoraciones = db.prepare('SELECT * FROM valoraciones ORDER BY fecha DESC').all();
  res.json(valoraciones);
});

// Ruta: calcular precio taxi con Google Maps
app.get('/precio', async (req, res) => {
  const { origen, destino } = req.query;

  try {
    const response = await mapsClient.distancematrix({
      params: {
        origins: [origen],
        destinations: [destino],
        language: 'es',
        key: GOOGLE_API_KEY,
      }
    });

    const elemento = response.data.rows[0].elements[0];

    if (elemento.status !== 'OK') {
      return res.json({ error: 'No se encontró la ruta' });
    }

    const distanciaM = elemento.distance.value;
    const distanciaKm = (distanciaM / 1000).toFixed(1);
    const duracion = elemento.duration.text;

    // Tarifa taxi española aproximada
    const precio = (2.40 + distanciaKm * 1.10).toFixed(2);

    res.json({
      origen,
      destino,
      distancia: `${distanciaKm} km`,
      duracion,
      precio
    });

  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Error consultando Google Maps' });
  }
});

app.listen(PORT, () => {
  console.log(`🚗 Servidor Javify corriendo en http://localhost:${PORT}`);
});