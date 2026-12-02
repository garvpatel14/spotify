import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { pool, initDatabase } from './db.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);
const TOKEN_SECRET = process.env.TOKEN_SECRET || 'spotify_clone_secret_key_2026';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = stored.split(':');
  const hash = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(hash, Buffer.from(key, 'hex'));
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }
}

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// Auth: Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password || password.length < 4) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 4 chars) are required' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [cleanEmail]);
    if (existing.rowCount > 0) {
      return res.status(409).json({ error: 'Email is already registered' });
    }
    const passwordHash = hashPassword(password);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, is_premium, created_at`,
      [name.trim(), cleanEmail, passwordHash]
    );
    const user = rows[0];
    const token = signToken({ id: user.id, email: user.email });
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [cleanEmail]);
    if (rows.length === 0 || !verifyPassword(password, rows[0].password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const { password_hash: _ph, ...user } = rows[0];
    const token = signToken({ id: user.id, email: user.email });
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth: Current user
app.get('/api/auth/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const decoded = verifyToken(token);
    if (!decoded) return res.status(401).json({ error: 'Unauthorized' });

    const { rows } = await pool.query(
      'SELECT id, name, email, is_premium, created_at FROM users WHERE id = $1',
      [decoded.id]
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auth: Upgrade to Premium
app.post('/api/auth/upgrade', async (req, res) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const decoded = verifyToken(token);
    if (!decoded) return res.status(401).json({ error: 'Please log in to upgrade to Premium' });

    const { rows } = await pool.query(
      'UPDATE users SET is_premium = TRUE WHERE id = $1 RETURNING id, name, email, is_premium, created_at',
      [decoded.id]
    );
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all tracks (with optional search ?q=)
app.get('/api/tracks', async (req, res) => {
  try {
    const q = (req.query.q || '').trim().toLowerCase();
    if (!q) {
      const { rows } = await pool.query('SELECT * FROM tracks ORDER BY id ASC');
      return res.json(rows);
    }
    const likePattern = `%${q}%`;
    const { rows } = await pool.query(
      `SELECT DISTINCT t.*
       FROM tracks t
       LEFT JOIN playlist_tracks pt ON pt.track_id = t.id
       LEFT JOIN playlists p ON p.id = pt.playlist_id
       WHERE LOWER(t.title) LIKE $1
          OR LOWER(t.artist) LIKE $1
          OR LOWER(t.album) LIKE $1
          OR LOWER(COALESCE(p.name, '')) LIKE $1
       ORDER BY t.id ASC`,
      [likePattern]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all playlists with track counts
app.get('/api/playlists', async (_req, res) => {
  try {
    const { rows: playlists } = await pool.query(
      `SELECT p.*,
        CASE
          WHEN p.id = 'liked' THEN (SELECT COUNT(*)::int FROM liked_tracks)
          ELSE (SELECT COUNT(*)::int FROM playlist_tracks pt WHERE pt.playlist_id = p.id)
        END AS track_count
       FROM playlists p
       ORDER BY p.is_custom ASC, p.created_at ASC`
    );
    res.json(playlists);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single playlist with its tracks
app.get('/api/playlists/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: plRows } = await pool.query('SELECT * FROM playlists WHERE id = $1', [id]);
    if (plRows.length === 0) {
      return res.status(404).json({ error: 'Playlist not found' });
    }
    const playlist = plRows[0];

    let tracks;
    if (id === 'liked') {
      const { rows } = await pool.query(
        `SELECT t.*
         FROM tracks t
         INNER JOIN liked_tracks lt ON lt.track_id = t.id
         ORDER BY lt.liked_at DESC, t.id ASC`
      );
      tracks = rows;
    } else {
      const { rows } = await pool.query(
        `SELECT t.*
         FROM tracks t
         INNER JOIN playlist_tracks pt ON pt.track_id = t.id
         WHERE pt.playlist_id = $1
         ORDER BY pt.position ASC, t.id ASC`,
        [id]
      );
      tracks = rows;
    }

    res.json({ ...playlist, tracks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create custom playlist
app.post('/api/playlists', async (req, res) => {
  try {
    const { name, description = '', trackIds = [] } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Playlist name is required' });
    }

    const id = `custom-${Date.now()}`;
    const artIndex = (Math.floor(Math.random() * 8) + 1);
    const { rows } = await pool.query(
      `INSERT INTO playlists (id, name, description, art, icon, type, category, color, is_custom, is_saved)
       VALUES ($1, $2, $3, $4, 'music', 'Playlist', 'music', 'rgba(29, 185, 84, 0.45)', TRUE, TRUE)
       RETURNING *`,
      [id, name.trim(), description.trim() || 'Custom playlist', `art-${artIndex}`]
    );

    const initialTracks = Array.isArray(trackIds) && trackIds.length ? trackIds : [1, 4, 7];
    for (let i = 0; i < initialTracks.length; i++) {
      await pool.query(
        `INSERT INTO playlist_tracks (playlist_id, track_id, position)
         VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
        [id, Number(initialTracks[i]), i]
      );
    }

    res.status(201).json({ ...rows[0], track_count: initialTracks.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update custom playlist name/description
app.patch('/api/playlists/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Playlist name is required' });
    }
    const { rows } = await pool.query(
      `UPDATE playlists
       SET name = $1, description = $2
       WHERE id = $3 AND is_custom = TRUE
       RETURNING *`,
      [name.trim(), (description || '').trim(), id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Custom playlist not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle playlist saved state
app.patch('/api/playlists/:id/save', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows } = await pool.query(
      `UPDATE playlists SET is_saved = NOT is_saved WHERE id = $1 RETURNING *`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Playlist not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add track to playlist
app.post('/api/playlists/:id/tracks', async (req, res) => {
  try {
    const { id } = req.params;
    const { trackId } = req.body;
    if (!trackId) return res.status(400).json({ error: 'trackId is required' });

    const { rows: maxRows } = await pool.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM playlist_tracks WHERE playlist_id = $1',
      [id]
    );
    await pool.query(
      `INSERT INTO playlist_tracks (playlist_id, track_id, position)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [id, Number(trackId), maxRows[0].next_pos]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Remove track from playlist
app.delete('/api/playlists/:id/tracks/:trackId', async (req, res) => {
  try {
    const { id, trackId } = req.params;
    await pool.query(
      'DELETE FROM playlist_tracks WHERE playlist_id = $1 AND track_id = $2',
      [id, Number(trackId)]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete custom playlist
app.delete('/api/playlists/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query(
      'DELETE FROM playlists WHERE id = $1 AND is_custom = TRUE',
      [id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Custom playlist not found' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get liked track IDs
app.get('/api/likes', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT track_id FROM liked_tracks ORDER BY liked_at DESC');
    res.json(rows.map(r => r.track_id));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle liked track
app.post('/api/likes/:trackId', async (req, res) => {
  try {
    const trackId = Number(req.params.trackId);
    const existing = await pool.query('SELECT 1 FROM liked_tracks WHERE track_id = $1', [trackId]);
    let liked;
    if (existing.rowCount > 0) {
      await pool.query('DELETE FROM liked_tracks WHERE track_id = $1', [trackId]);
      liked = false;
    } else {
      await pool.query('INSERT INTO liked_tracks (track_id) VALUES ($1) ON CONFLICT DO NOTHING', [trackId]);
      liked = true;
    }
    const { rows } = await pool.query('SELECT track_id FROM liked_tracks ORDER BY liked_at DESC');
    res.json({ liked, likedIds: rows.map(r => r.track_id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve production build if dist exists
const distDir = path.join(__dirname, '..', 'dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Spotify backend running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize PostgreSQL database:', err);
    process.exit(1);
  });
