import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const { Pool, Client } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const useConnectionString = Boolean(process.env.DATABASE_URL);

function getSslConfig() {
  if (process.env.PGSSL === 'false') return false;
  if (process.env.PGSSL === 'true') return { rejectUnauthorized: false };
  if (!process.env.DATABASE_URL) return false;
  try {
    const host = new URL(process.env.DATABASE_URL).hostname;
    // Render internal hostnames (e.g. dpg-xxx-a) have no dots and don't use SSL
    return host.includes('.') ? { rejectUnauthorized: false } : false;
  } catch {
    return { rejectUnauthorized: false };
  }
}

const dbConfig = useConnectionString
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: getSslConfig(),
    }
  : {
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || '',
      database: process.env.PGDATABASE || 'spotify_clone',
    };

export const pool = new Pool(dbConfig);

const seedPlaylists = [
  { id: 'liked', name: 'Liked Songs', description: 'Your favorite tracks in one place', art: 'art-liked', icon: 'heart', type: 'Playlist', category: 'music', color: 'rgba(80, 56, 160, 0.55)', is_custom: false, is_saved: true },
  { id: 'discover', name: 'Discover Weekly', description: 'Your weekly mixtape of fresh music', art: 'art-3', icon: 'compass', type: 'Playlist', category: 'music', color: 'rgba(20, 138, 8, 0.5)', is_custom: false, is_saved: true },
  { id: 'radar', name: 'Release Radar', description: 'Catch all the latest music from artists you follow', art: 'art-4', icon: 'zap', type: 'Playlist', category: 'music', color: 'rgba(141, 103, 171, 0.5)', is_custom: false, is_saved: true },
  { id: 'mix1', name: 'Daily Mix 1', description: 'The Weeknd, Daft Punk and more', art: 'art-1', icon: 'disc', type: 'Playlist', category: 'music', color: 'rgba(30, 50, 100, 0.6)', is_custom: false, is_saved: true },
  { id: 'mix2', name: 'Daily Mix 2', description: 'Post Malone, Swae Lee and more', art: 'art-5', icon: 'headphones', type: 'Playlist', category: 'music', color: 'rgba(225, 51, 0, 0.5)', is_custom: false, is_saved: false },
  { id: 'repeat', name: 'On Repeat', description: "Songs you can't get enough of", art: 'art-2', icon: 'repeat', type: 'Playlist', category: 'music', color: 'rgba(232, 17, 91, 0.5)', is_custom: false, is_saved: false },
  { id: 'chill', name: 'Chill Lounge', description: 'Kick back and relax with smooth melodies', art: 'art-6', icon: 'cloud', type: 'Playlist', category: 'podcasts', color: 'rgba(0, 100, 80, 0.55)', is_custom: false, is_saved: false },
  { id: 'focus', name: 'Deep Focus', description: 'Keep calm and focus with ambient & piano', art: 'art-7', icon: 'brain', type: 'Playlist', category: 'podcasts', color: 'rgba(40, 62, 163, 0.55)', is_custom: false, is_saved: false },
  { id: 'jazz', name: 'Jazz Vibes', description: 'The original chill instrumental', art: 'art-8', icon: 'radio', type: 'Playlist', category: 'music', color: 'rgba(186, 93, 7, 0.55)', is_custom: false, is_saved: false },
  { id: 'workout', name: 'Workout Beats', description: 'Pump up the energy for your workout', art: 'art-5', icon: 'flame', type: 'Playlist', category: 'music', color: 'rgba(225, 51, 0, 0.5)', is_custom: false, is_saved: false },
];

const seedTracks = [
  { title: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', duration: 200, art: 'art-1', icon: 'zap', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', playlistId: 'mix1' },
  { title: 'Save Your Tears', artist: 'The Weeknd', album: 'After Hours', duration: 215, art: 'art-1', icon: 'droplet', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', playlistId: 'mix1' },
  { title: 'Starboy', artist: 'The Weeknd, Daft Punk', album: 'Starboy', duration: 230, art: 'art-2', icon: 'star', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', playlistId: 'mix1' },

  { title: 'Shape of You', artist: 'Ed Sheeran', album: '÷ (Divide)', duration: 233, art: 'art-3', icon: 'music', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3', playlistId: 'discover' },
  { title: 'Perfect', artist: 'Ed Sheeran', album: '÷ (Divide)', duration: 263, art: 'art-3', icon: 'heart', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', playlistId: 'discover' },
  { title: 'Thinking Out Loud', artist: 'Ed Sheeran', album: 'x (Multiply)', duration: 281, art: 'art-6', icon: 'disc', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', playlistId: 'discover' },

  { title: 'Levitating', artist: 'Dua Lipa', album: 'Future Nostalgia', duration: 203, art: 'art-4', icon: 'sparkles', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3', playlistId: 'radar' },
  { title: "Don't Start Now", artist: 'Dua Lipa', album: 'Future Nostalgia', duration: 183, art: 'art-4', icon: 'flame', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', playlistId: 'radar' },
  { title: 'Physical', artist: 'Dua Lipa', album: 'Future Nostalgia', duration: 194, art: 'art-2', icon: 'zap', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3', playlistId: 'radar' },

  { title: 'Sunflower', artist: 'Post Malone, Swae Lee', album: 'Spider-Verse', duration: 158, art: 'art-5', icon: 'sun', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3', playlistId: 'mix2' },
  { title: 'Circles', artist: 'Post Malone', album: "Hollywood's Bleeding", duration: 215, art: 'art-7', icon: 'disc', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3', playlistId: 'mix2' },
  { title: 'Better Now', artist: 'Post Malone', album: 'beerbongs & bentleys', duration: 231, art: 'art-8', icon: 'headphones', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3', playlistId: 'mix2' },

  { title: 'As It Was', artist: 'Harry Styles', album: "Harry's House", duration: 167, art: 'art-2', icon: 'repeat', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3', playlistId: 'repeat' },
  { title: 'Watermelon Sugar', artist: 'Harry Styles', album: 'Fine Line', duration: 174, art: 'art-5', icon: 'sun', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3', playlistId: 'repeat' },
  { title: 'Golden', artist: 'Harry Styles', album: 'Fine Line', duration: 206, art: 'art-8', icon: 'star', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3', playlistId: 'repeat' },

  { title: 'Someone Like You', artist: 'Adele', album: '21', duration: 285, art: 'art-7', icon: 'cloud', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3', playlistId: 'chill' },
  { title: 'Easy On Me', artist: 'Adele', album: '30', duration: 224, art: 'art-6', icon: 'feather', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', playlistId: 'chill' },

  { title: 'Deep Focus Ambient', artist: 'Brainwave Collective', album: 'Study Flow', duration: 189, art: 'art-1', icon: 'brain', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3', playlistId: 'focus' },
  { title: 'Peaceful Piano', artist: 'Ludovico Echo', album: 'Quiet Keys', duration: 200, art: 'art-6', icon: 'music', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3', playlistId: 'focus' },

  { title: 'Lovely', artist: 'Billie Eilish, Khalid', album: '13 Reasons Why', duration: 200, art: 'art-7', icon: 'moon', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3', playlistId: 'jazz' },
  { title: 'Ocean Eyes', artist: 'Billie Eilish', album: "Don't Smile at Me", duration: 200, art: 'art-1', icon: 'droplet', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3', playlistId: 'jazz' },

  { title: 'Stronger', artist: 'Kanye West', album: 'Graduation', duration: 311, art: 'art-5', icon: 'flame', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3', playlistId: 'workout' },
  { title: 'POWER', artist: 'Kanye West', album: 'My Beautiful Dark Twisted Fantasy', duration: 292, art: 'art-2', icon: 'zap', audio_url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3', playlistId: 'workout' },
];

export async function initDatabase() {
  // Ensure local database exists when not using a managed DATABASE_URL
  if (!useConnectionString) {
    const adminClient = new Client({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      database: 'postgres',
    });

    try {
      await adminClient.connect();
      const res = await adminClient.query(
        'SELECT 1 FROM pg_database WHERE datname = $1',
        [dbConfig.database]
      );
      if (res.rowCount === 0) {
        await adminClient.query(`CREATE DATABASE "${dbConfig.database}"`);
        console.log(`Created PostgreSQL database "${dbConfig.database}"`);
      }
    } finally {
      await adminClient.end();
    }
  }

  // Run schema
  const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await pool.query(schemaSql);

  // Seed if tracks table is empty
  const { rows: countRows } = await pool.query('SELECT COUNT(*)::int AS count FROM tracks');
  if (countRows[0].count === 0) {
    for (const pl of seedPlaylists) {
      await pool.query(
        `INSERT INTO playlists (id, name, description, art, icon, type, category, color, is_custom, is_saved)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [pl.id, pl.name, pl.description, pl.art, pl.icon, pl.type, pl.category, pl.color, pl.is_custom, pl.is_saved]
      );
    }

    let pos = 0;
    for (const t of seedTracks) {
      const { rows } = await pool.query(
        `INSERT INTO tracks (title, artist, album, duration, art, icon, audio_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [t.title, t.artist, t.album, t.duration, t.art, t.icon, t.audio_url]
      );
      const trackId = rows[0].id;
      await pool.query(
        `INSERT INTO playlist_tracks (playlist_id, track_id, position)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [t.playlistId, trackId, pos++]
      );
    }

    // Seed initial liked tracks (1, 4, 7, 13)
    for (const trackId of [1, 4, 7, 13]) {
      await pool.query(
        `INSERT INTO liked_tracks (track_id) VALUES ($1) ON CONFLICT DO NOTHING`,
        [trackId]
      );
    }
    console.log('Seeded Spotify playlists, tracks, and liked tracks into PostgreSQL');
  }
}
