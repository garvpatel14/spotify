import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Compass,
  Disc,
  Droplet,
  Feather,
  Flame,
  Headphones,
  Heart,
  Home,
  Library,
  ListMusic,
  Maximize2,
  Mic2,
  Moon,
  Music,
  PanelRight,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Volume1,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { api } from './api';

const ICON_MAP = {
  heart: Heart,
  compass: Compass,
  zap: Zap,
  disc: Disc,
  headphones: Headphones,
  repeat: Repeat,
  cloud: Cloud,
  brain: Brain,
  radio: Radio,
  flame: Flame,
  droplet: Droplet,
  star: Star,
  music: Music,
  sparkles: Sparkles,
  sun: Sun,
  feather: Feather,
  moon: Moon,
};

const POPULAR_ARTISTS = [
  { name: 'The Weeknd', role: 'Artist', art: 'art-1', icon: 'zap' },
  { name: 'Dua Lipa', role: 'Artist', art: 'art-4', icon: 'sparkles' },
  { name: 'Ed Sheeran', role: 'Artist', art: 'art-3', icon: 'music' },
  { name: 'Harry Styles', role: 'Artist', art: 'art-2', icon: 'star' },
  { name: 'Adele', role: 'Artist', art: 'art-7', icon: 'feather' },
];

const BROWSE_CATEGORIES = [
  { title: 'Pop', color: '#148a08', icon: 'star' },
  { title: 'Hip-Hop', color: '#bc5900', icon: 'flame' },
  { title: 'Workout', color: '#e8115b', icon: 'zap' },
  { title: 'Chill', color: '#1e3264', icon: 'cloud' },
  { title: 'Focus', color: '#503750', icon: 'brain' },
  { title: 'Electronic', color: '#006450', icon: 'disc' },
  { title: 'Indie', color: '#e13300', icon: 'music' },
  { title: 'Jazz', color: '#8d67ab', icon: 'radio' },
];

function RenderIcon({ name, size = 20 }) {
  const IconComp = ICON_MAP[name] || Music;
  return <IconComp size={size} />;
}

function SpotifyLogo() {
  return (
    <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5C6.201 1.5 1.5 6.201 1.5 12S6.201 22.5 12 22.5 22.5 17.799 22.5 12 17.799 1.5 12 1.5zm4.815 15.146a.748.748 0 0 1-1.03.249c-2.82-1.724-6.37-2.113-10.553-1.158a.75.75 0 1 1-.334-1.463c4.576-1.045 8.5-.595 11.668 1.341a.75.75 0 0 1 .249 1.031zm1.471-3.274a.937.937 0 0 1-1.288.309c-3.227-1.983-8.146-2.558-11.963-1.4a.938.938 0 0 1-.544-1.795c4.36-1.324 9.78-.683 13.486 1.595a.937.937 0 0 1 .309 1.291zm.126-3.41C14.544 7.666 8.163 7.454 4.47 8.575a1.125 1.125 0 0 1-.654-2.153c4.24-1.287 11.285-1.038 15.74 1.607a1.125 1.125 0 0 1-1.144 1.933z" />
    </svg>
  );
}

function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function App() {
  const [playlists, setPlaylists] = useState([]);
  const [allTracks, setAllTracks] = useState([]);
  const [likedIds, setLikedIds] = useState(new Set());
  const [activePlaylistDetail, setActivePlaylistDetail] = useState(null);

  const [libraryFilter, setLibraryFilter] = useState('all');
  const [homeFilter, setHomeFilter] = useState('all');
  const [ambientColor, setAmbientColor] = useState('rgba(83, 45, 165, 0.45)');

  const [navHistory, setNavHistory] = useState([{ view: 'home', playlistId: null }]);
  const [navIndex, setNavIndex] = useState(0);
  const currentNav = navHistory[navIndex] || { view: 'home', playlistId: null };

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);

  // Playback state
  const [queue, setQueue] = useState([]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [activePlayingPlaylistId, setActivePlayingPlaylistId] = useState('liked');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState(0); // 0: off, 1: all, 2: one
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const lastVolumeRef = useRef(0.7);

  // Auth & UI modals
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // Panels & modals
  const [showRightPanel, setShowRightPanel] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState('nowPlaying');
  const [showLyricsModal, setShowLyricsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newPlaylistDesc, setNewPlaylistDesc] = useState('');
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState(null);
  const [showEditPlaylistModal, setShowEditPlaylistModal] = useState(false);
  const [editPlaylistName, setEditPlaylistName] = useState('');
  const [editPlaylistDesc, setEditPlaylistDesc] = useState('');
  const [toast, setToast] = useState('');
  const [playNonce, setPlayNonce] = useState(0);
  const [useFallbackTimer, setUseFallbackTimer] = useState(false);

  const audioRef = useRef(null);
  const searchInputRef = useRef(null);
  const progressRef = useRef(null);
  const volumeRef = useRef(null);
  const profileMenuRef = useRef(null);
  const isDraggingProgress = useRef(false);
  const isDraggingVolume = useRef(false);
  const toastTimer = useRef(null);
  const effectiveDurationRef = useRef(0);

  const currentTrack = queue[currentTrackIndex] || null;
  effectiveDurationRef.current = duration || currentTrack?.duration || 0;

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2400);
  };

  // Load initial data from PostgreSQL API
  const refreshLibraryData = async () => {
    const [pls, tracks, likes] = await Promise.all([
      api.getPlaylists(),
      api.getTracks(),
      api.getLikes(),
    ]);
    setPlaylists(pls);
    setAllTracks(tracks);
    setLikedIds(new Set(likes));
    return { pls, tracks, likes };
  };

  useEffect(() => {
    const token = localStorage.getItem('spotify_token');
    if (token) {
      api.getMe()
        .then((res) => setUser(res.user))
        .catch(() => localStorage.removeItem('spotify_token'))
        .finally(() => setAuthChecked(true));
    } else {
      setAuthChecked(true);
    }
    refreshLibraryData()
      .then(({ tracks, likes }) => {
        const likedTracks = tracks.filter((t) => likes.includes(t.id));
        const initialQueue = likedTracks.length ? likedTracks : tracks;
        setQueue(initialQueue);
        setCurrentTrackIndex(0);
      })
      .catch((err) => showToast(`API Error: ${err.message}`));
  }, []);

  // Sync audio source & playback cleanly without race conditions
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack || !user) return;
    setUseFallbackTimer(false);
    if (audio.src !== currentTrack.audio_url) {
      audio.src = currentTrack.audio_url;
      audio.load();
      setCurrentTime(0);
      setDuration(currentTrack.duration || 0);
    }
    if (isPlaying) {
      audio.play().catch((err) => {
        if (err?.name !== 'AbortError') {
          setUseFallbackTimer(true);
        }
      });
    }
  }, [currentTrack?.id, user?.id, playNonce]);

  // Fallback progress timer if external audio URL is unreachable
  useEffect(() => {
    if (!isPlaying || !useFallbackTimer || !currentTrack) return;
    const totalDur = duration || currentTrack.duration || 180;
    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 1 >= totalDur) {
          handleTrackEnded();
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isPlaying, useFallbackTimer, currentTrack?.id, duration]);

  // Sync volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted, user?.id]);

  // Close profile menu on outside click
  useEffect(() => {
    const onDocClick = (e) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Live search via backend
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(() => {
      api.getTracks(searchQuery).then(setSearchResults).catch(() => {});
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Drag listeners for progress & volume
  useEffect(() => {
    const onMove = (e) => {
      if (isDraggingProgress.current && progressRef.current) {
        const rect = progressRef.current.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const dur = audioRef.current?.duration || effectiveDurationRef.current;
        if (dur) {
          const nextTime = pct * dur;
          if (audioRef.current && audioRef.current.duration) {
            audioRef.current.currentTime = nextTime;
          }
          setCurrentTime(nextTime);
        }
      }
      if (isDraggingVolume.current && volumeRef.current) {
        const rect = volumeRef.current.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        setVolume(pct);
        if (pct > 0) lastVolumeRef.current = pct;
        setIsMuted(pct === 0);
      }
    };
    const onUp = () => {
      isDraggingProgress.current = false;
      isDraggingVolume.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (!user || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (audioRef.current) {
            audioRef.current.currentTime = Math.min(audioRef.current.duration || 0, audioRef.current.currentTime + 5);
          }
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (audioRef.current) {
            audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 5);
          }
          break;
        case 'KeyM':
          e.preventDefault();
          toggleMute();
          break;
        case 'KeyN':
          e.preventDefault();
          nextTrack();
          break;
        case 'KeyP':
          e.preventDefault();
          previousTrack();
          break;
        case 'KeyS':
          e.preventDefault();
          setIsShuffle((s) => !s);
          break;
        case 'KeyR':
          e.preventDefault();
          setRepeatMode((r) => (r + 1) % 3);
          break;
        case 'KeyL':
          e.preventDefault();
          if (currentTrack) handleToggleLike(currentTrack.id);
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Navigation
  const navigateTo = (view, playlistId = null) => {
    const curr = navHistory[navIndex];
    if (curr && curr.view === view && curr.playlistId === playlistId) return;
    const next = [...navHistory.slice(0, navIndex + 1), { view, playlistId }];
    setNavHistory(next);
    setNavIndex(next.length - 1);
  };

  const openPlaylist = async (playlistId, push = true) => {
    try {
      const detail = await api.getPlaylist(playlistId);
      setActivePlaylistDetail(detail);
      setAmbientColor(detail.color || 'rgba(83, 45, 165, 0.5)');
      if (push) navigateTo('playlist', playlistId);
    } catch (err) {
      showToast(err.message);
    }
  };

  const goBack = () => {
    if (navIndex <= 0) return;
    const prev = navHistory[navIndex - 1];
    setNavIndex(navIndex - 1);
    if (prev.view === 'playlist') openPlaylist(prev.playlistId, false);
  };

  const goForward = () => {
    if (navIndex >= navHistory.length - 1) return;
    const nxt = navHistory[navIndex + 1];
    setNavIndex(navIndex + 1);
    if (nxt.view === 'playlist') openPlaylist(nxt.playlistId, false);
  };

  // Playback handlers
  const playQueueAt = (tracks, idx, playlistId = null) => {
    if (!tracks.length) return showToast('No tracks in this playlist');
    setQueue(tracks);
    setCurrentTrackIndex(idx);
    setActivePlayingPlaylistId(playlistId);
    setIsPlaying(true);
    setPlayNonce((n) => n + 1);
  };

  const playPlaylist = async (playlistId, shuffleFirst = false) => {
    if (!shuffleFirst && activePlayingPlaylistId === playlistId && queue.length > 0) {
      togglePlay();
      return;
    }
    const detail = await api.getPlaylist(playlistId);
    if (!detail.tracks.length) return showToast('This playlist has no tracks yet');
    if (shuffleFirst) setIsShuffle(true);
    const startIdx = shuffleFirst ? Math.floor(Math.random() * detail.tracks.length) : 0;
    playQueueAt(detail.tracks, startIdx, playlistId);
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (!audio.src && currentTrack.audio_url) {
        audio.src = currentTrack.audio_url;
        audio.load();
      }
      setIsPlaying(true);
      if (!useFallbackTimer) {
        audio.play().catch((err) => {
          if (err?.name !== 'AbortError') {
            setUseFallbackTimer(true);
          }
        });
      }
    }
  };

  const nextTrack = () => {
    if (!queue.length) return;
    let nextIdx;
    if (isShuffle && queue.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * queue.length);
      } while (nextIdx === currentTrackIndex);
    } else {
      nextIdx = (currentTrackIndex + 1) % queue.length;
    }
    setCurrentTrackIndex(nextIdx);
  };

  const previousTrack = () => {
    if (!queue.length || !audioRef.current) return;
    if (audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    setCurrentTrackIndex((currentTrackIndex - 1 + queue.length) % queue.length);
  };

  const handleTrackEnded = () => {
    if (repeatMode === 2 && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    } else if (repeatMode === 1 || currentTrackIndex < queue.length - 1) {
      nextTrack();
    } else {
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (isMuted || volume === 0) {
      setVolume(lastVolumeRef.current || 0.7);
      setIsMuted(false);
    } else {
      lastVolumeRef.current = volume;
      setIsMuted(true);
    }
  };

  // Database mutations
  const handleToggleLike = async (trackId) => {
    try {
      const res = await api.toggleLike(trackId);
      setLikedIds(new Set(res.likedIds));
      showToast(res.liked ? 'Added to Liked Songs' : 'Removed from Liked Songs');
      const pls = await api.getPlaylists();
      setPlaylists(pls);
      if (currentNav.view === 'playlist' && currentNav.playlistId === 'liked') {
        openPlaylist('liked', false);
      }
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleSavePlaylist = async (playlistId) => {
    try {
      const updated = await api.toggleSavePlaylist(playlistId);
      setActivePlaylistDetail((prev) => (prev ? { ...prev, is_saved: updated.is_saved } : prev));
      showToast(updated.is_saved ? 'Saved to Your Library' : 'Removed from Your Library');
      const pls = await api.getPlaylists();
      setPlaylists(pls);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreatePlaylist = async (e) => {
    e.preventDefault();
    if (!newPlaylistName.trim()) return;
    try {
      const created = await api.createPlaylist({
        name: newPlaylistName,
        description: newPlaylistDesc,
      });
      setShowCreateModal(false);
      setNewPlaylistName('');
      setNewPlaylistDesc('');
      await refreshLibraryData();
      openPlaylist(created.id);
      showToast(`Created "${created.name}"`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDeletePlaylist = async (playlistId) => {
    try {
      await api.deletePlaylist(playlistId);
      await refreshLibraryData();
      navigateTo('home');
      showToast('Playlist deleted');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleAddTrackToPlaylist = async (playlistId, track) => {
    try {
      await api.addTrackToPlaylist(playlistId, track.id);
      await refreshLibraryData();
      if (currentNav.view === 'playlist' && currentNav.playlistId === playlistId) {
        openPlaylist(playlistId, false);
      }
      setAddToPlaylistTrack(null);
      showToast(`Added "${track.title}" to playlist`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleRemoveTrackFromPlaylist = async (playlistId, trackId) => {
    try {
      await api.removeTrackFromPlaylist(playlistId, trackId);
      await refreshLibraryData();
      openPlaylist(playlistId, false);
      showToast('Removed from playlist');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleUpdatePlaylist = async (e) => {
    e.preventDefault();
    if (!activePlaylistDetail || !editPlaylistName.trim()) return;
    try {
      await api.updatePlaylist(activePlaylistDetail.id, {
        name: editPlaylistName,
        description: editPlaylistDesc,
      });
      await refreshLibraryData();
      openPlaylist(activePlaylistDetail.id, false);
      setShowEditPlaylistModal(false);
      showToast('Playlist updated');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authMode === 'register') {
        await api.register({ name: authName, email: authEmail, password: authPassword });
        setAuthName('');
        setAuthPassword('');
        setAuthMode('login');
        showToast('Account created! Please log in.');
        return;
      }
      const res = await api.login({ email: authEmail, password: authPassword });
      localStorage.setItem('spotify_token', res.token);
      setUser(res.user);
      setAuthName('');
      setAuthEmail('');
      setAuthPassword('');
      showToast(`Welcome, ${res.user.name}!`);
    } catch (err) {
      setAuthError(err.message);
    }
  };

  const handleLogout = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    localStorage.removeItem('spotify_token');
    setUser(null);
    setShowProfileMenu(false);
    showToast('Logged out');
  };

  const filteredHomePlaylists = playlists.filter(
    (p) => !p.is_custom && (homeFilter === 'all' || p.category === homeFilter)
  );

  const effectiveDuration = duration || currentTrack?.duration || 0;
  const progressPct = effectiveDuration ? (currentTime / effectiveDuration) * 100 : 0;

  if (!authChecked) {
    return (
      <div className="auth-page">
        <div className="auth-card-brand">
          <SpotifyLogo />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-card-brand">
            <SpotifyLogo />
            <h1>{authMode === 'login' ? 'Log in to Spotify' : 'Sign up to start listening'}</h1>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${authMode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
            >
              Log in
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setAuthMode('register');
                setAuthError('');
              }}
            >
              Register
            </button>
          </div>

          {authError && <div className="auth-error">{authError}</div>}

          <form onSubmit={handleAuthSubmit}>
            {authMode === 'register' && (
              <>
                <label className="modal-label" htmlFor="gateName">
                  Display Name
                </label>
                <input
                  id="gateName"
                  type="text"
                  className="modal-input"
                  placeholder="What should we call you?"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  required
                />
              </>
            )}
            <label className="modal-label" htmlFor="gateEmail">
              Email address
            </label>
            <input
              id="gateEmail"
              type="email"
              className="modal-input"
              placeholder="name@domain.com"
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              required
            />
            <label className="modal-label" htmlFor="gatePassword">
              Password
            </label>
            <input
              id="gatePassword"
              type="password"
              className="modal-input"
              placeholder="Password (min 4 characters)"
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              minLength={4}
              required
            />
            <button type="submit" className="auth-submit-btn">
              {authMode === 'login' ? 'Log In' : 'Create Account'}
            </button>
          </form>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }

  return (
    <div className="spotify-shell">
      {/* Global Topbar */}
      <header className="global-topbar">
        <div className="topbar-left">
          <a
            href="#home"
            className="spotify-brand"
            title="Spotify"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('home');
            }}
          >
            <SpotifyLogo />
          </a>
          <div className="history-nav">
            <button className="circle-icon-btn" onClick={goBack} disabled={navIndex <= 0} title="Go back">
              <ChevronLeft size={16} />
            </button>
            <button
              className="circle-icon-btn"
              onClick={goForward}
              disabled={navIndex >= navHistory.length - 1}
              title="Go forward"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="topbar-center">
          <button
            className={`home-pill-btn ${currentNav.view === 'home' ? 'active' : ''}`}
            onClick={() => navigateTo('home')}
            title="Home"
          >
            <Home size={20} />
          </button>
          <div className="global-search-box">
            <Search size={18} className="search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="What do you want to play?"
              value={searchQuery}
              onFocus={() => navigateTo('search')}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (currentNav.view !== 'search') navigateTo('search');
              }}
            />
            {searchQuery && (
              <button
                className="search-clear-btn"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                title="Clear search"
              >
                <X size={16} />
              </button>
            )}
            <span className="search-divider" />
            <button
              className="browse-btn"
              onClick={() => {
                setSearchQuery('');
                navigateTo('search');
              }}
              title="Browse"
            >
              <Compass size={18} />
            </button>
          </div>
        </div>

        <div className="topbar-right">
          <div className="profile-menu-wrap" ref={profileMenuRef}>
            <button
              className="user-avatar-btn"
              onClick={() => setShowProfileMenu((v) => !v)}
              title={user.name}
            >
              <span className="avatar-circle">{user.name.charAt(0).toUpperCase()}</span>
            </button>
            {showProfileMenu && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
                <button className="dropdown-item" onClick={handleLogout}>
                  <span>Log out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Column Workspace */}
      <div className="workspace">
        {/* Left Sidebar: Your Library */}
        <aside className="sidebar-panel">
          <div className="library-header">
            <button
              className="library-title-btn"
              onClick={() => {
                setLibraryFilter('all');
                navigateTo('home');
              }}
              title="Reset library filter"
            >
              <Library size={20} />
              <span>Your Library</span>
            </button>
            <div className="library-actions">
              <button
                className="icon-circle-ghost"
                title="Create playlist"
                onClick={() => {
                  setNewPlaylistName(`My Playlist #${playlists.filter((p) => p.is_custom).length + 1}`);
                  setNewPlaylistDesc('');
                  setShowCreateModal(true);
                }}
              >
                <Plus size={18} />
              </button>
            </div>
          </div>

          <div className="library-chips">
            {['all', 'playlists', 'artists'].map((filter) => (
              <button
                key={filter}
                className={`chip ${libraryFilter === filter ? 'active' : ''}`}
                onClick={() => setLibraryFilter(filter)}
              >
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </button>
            ))}
          </div>

          <div className="library-list">
            {(libraryFilter === 'all' || libraryFilter === 'playlists') &&
              playlists.map((pl) => {
                const isActiveView = currentNav.view === 'playlist' && currentNav.playlistId === pl.id;
                const isPlayingHere = activePlayingPlaylistId === pl.id && isPlaying;
                return (
                  <div
                    key={pl.id}
                    className={`library-item ${isActiveView ? 'active' : ''} ${isPlayingHere ? 'playing' : ''}`}
                    onClick={() => openPlaylist(pl.id)}
                  >
                    <div className={`library-thumb ${pl.art}`}>
                      <RenderIcon name={pl.icon} size={18} />
                    </div>
                    <div className="library-item-info">
                      <div className="library-item-title">{pl.name}</div>
                      <div className="library-item-sub">
                        {pl.type} • {pl.track_count} song{pl.track_count === 1 ? '' : 's'}
                      </div>
                    </div>
                    {isPlayingHere && <Volume2 size={15} className="library-playing-icon" />}
                  </div>
                );
              })}

            {(libraryFilter === 'all' || libraryFilter === 'artists') &&
              POPULAR_ARTISTS.map((artist) => (
                <div
                  key={artist.name}
                  className="library-item"
                  onClick={() => {
                    setSearchQuery(artist.name);
                    navigateTo('search');
                  }}
                >
                  <div className={`library-thumb artist-round ${artist.art}`}>
                    <RenderIcon name={artist.icon} size={18} />
                  </div>
                  <div className="library-item-info">
                    <div className="library-item-title">{artist.name}</div>
                    <div className="library-item-sub">Artist</div>
                  </div>
                </div>
              ))}
          </div>
        </aside>

        {/* Center Main Panel */}
        <main className="main-panel">
          <div
            className="ambient-gradient"
            style={{
              background: `linear-gradient(180deg, ${ambientColor} 0%, rgba(18, 18, 18, 0) 100%)`,
            }}
          />

          {/* HOME VIEW */}
          {currentNav.view === 'home' && (
            <section className="view-section active">
              <div className="home-filter-bar">
                {['all', 'music', 'podcasts'].map((f) => (
                  <button
                    key={f}
                    className={`chip ${homeFilter === f ? 'active' : ''}`}
                    onClick={() => setHomeFilter(f)}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>

              <div className="section-block">
                <h2 className="greeting-title">{greeting}</h2>
                <div className="quick-picks-grid">
                  {filteredHomePlaylists.slice(0, 6).map((pl) => {
                    const isHerePlaying = activePlayingPlaylistId === pl.id && isPlaying;
                    return (
                      <div
                        key={pl.id}
                        className="quick-pick-item"
                        onMouseEnter={() => setAmbientColor(pl.color)}
                        onClick={() => openPlaylist(pl.id)}
                      >
                        <div className={`quick-pick-art ${pl.art}`}>
                          <RenderIcon name={pl.icon} size={20} />
                        </div>
                        <span className="quick-pick-title">{pl.name}</span>
                        <button
                          className="quick-pick-play"
                          title={isHerePlaying ? `Pause ${pl.name}` : `Play ${pl.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            playPlaylist(pl.id);
                          }}
                        >
                          {isHerePlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {filteredHomePlaylists.slice(1, 6).length > 0 && (
                <div className="section-block">
                  <div className="section-header">
                    <h2 className="section-title">Made For You</h2>
                  </div>
                  <div className="card-grid">
                    {filteredHomePlaylists.slice(1, 6).map((pl) => {
                      const isHerePlaying = activePlayingPlaylistId === pl.id && isPlaying;
                      return (
                        <div key={pl.id} className="media-card" onClick={() => openPlaylist(pl.id)}>
                          <div className={`media-card-art ${pl.art}`}>
                            <RenderIcon name={pl.icon} size={46} />
                            <button
                              className="card-play-btn"
                              title={isHerePlaying ? `Pause ${pl.name}` : `Play ${pl.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                playPlaylist(pl.id);
                              }}
                            >
                              {isHerePlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                            </button>
                          </div>
                          <div className="media-card-title">{pl.name}</div>
                          <div className="media-card-desc">{pl.description}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredHomePlaylists.slice(5, 10).length > 0 && (
                <div className="section-block">
                  <div className="section-header">
                    <h2 className="section-title">Recently played</h2>
                  </div>
                  <div className="card-grid">
                    {filteredHomePlaylists.slice(5, 10).map((pl) => {
                      const isHerePlaying = activePlayingPlaylistId === pl.id && isPlaying;
                      return (
                        <div key={pl.id} className="media-card" onClick={() => openPlaylist(pl.id)}>
                          <div className={`media-card-art ${pl.art}`}>
                            <RenderIcon name={pl.icon} size={46} />
                            <button
                              className="card-play-btn"
                              title={isHerePlaying ? `Pause ${pl.name}` : `Play ${pl.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                playPlaylist(pl.id);
                              }}
                            >
                              {isHerePlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                            </button>
                          </div>
                          <div className="media-card-title">{pl.name}</div>
                          <div className="media-card-desc">{pl.description}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="section-block">
                <div className="section-header">
                  <h2 className="section-title">Popular artists</h2>
                </div>
                <div className="card-grid">
                  {POPULAR_ARTISTS.map((artist) => (
                    <div
                      key={artist.name}
                      className="media-card"
                      onClick={() => {
                        setSearchQuery(artist.name);
                        navigateTo('search');
                      }}
                    >
                      <div className={`media-card-art artist-circle ${artist.art}`}>
                        <RenderIcon name={artist.icon} size={46} />
                        <button
                          className="card-play-btn"
                          title={`Play ${artist.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const artistTracks = allTracks.filter((t) =>
                              t.artist.toLowerCase().includes(artist.name.toLowerCase())
                            );
                            playQueueAt(artistTracks, 0, null);
                          }}
                        >
                          <Play size={20} fill="currentColor" />
                        </button>
                      </div>
                      <div className="media-card-title">{artist.name}</div>
                      <div className="media-card-desc">{artist.role}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* SEARCH VIEW */}
          {currentNav.view === 'search' && (
            <section className="view-section active">
              {searchQuery.trim() ? (
                searchResults.length > 0 ? (
                  <div className="search-results-layout">
                    <div className="top-result-col">
                      <h2 className="section-title">Top result</h2>
                      <div className="top-result-card" onClick={() => playQueueAt(searchResults, 0, null)}>
                        <div className={`top-result-art ${searchResults[0].art}`}>
                          <RenderIcon name={searchResults[0].icon} size={38} />
                        </div>
                        <div className="top-result-title">{searchResults[0].title}</div>
                        <div className="top-result-sub">
                          <span className="top-result-badge">Song</span>
                          <span>{searchResults[0].artist}</span>
                        </div>
                        <button className="card-play-btn">
                          <Play size={20} fill="currentColor" />
                        </button>
                      </div>
                    </div>
                    <div className="songs-result-col">
                      <h2 className="section-title">Songs</h2>
                      <div className="search-songs-list">
                        {searchResults.slice(0, 6).map((track, idx) => (
                          <div
                            key={track.id}
                            className="search-song-row"
                            onClick={() => playQueueAt(searchResults, idx, null)}
                          >
                            <div className={`search-song-thumb ${track.art}`}>
                              <RenderIcon name={track.icon} size={16} />
                            </div>
                            <div className="search-song-info">
                              <div className="search-song-title">{track.title}</div>
                              <div className="search-song-artist">{track.artist}</div>
                            </div>
                            <div className="search-song-dur">{formatTime(track.duration)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p style={{ color: 'var(--text-subdued)', paddingTop: 24 }}>
                    No results found for &ldquo;{searchQuery}&rdquo;
                  </p>
                )
              ) : (
                <div>
                  <h2 className="section-title" style={{ marginBottom: 16 }}>
                    Browse all
                  </h2>
                  <div className="browse-grid">
                    {BROWSE_CATEGORIES.map((cat) => (
                      <div
                        key={cat.title}
                        className="browse-card"
                        style={{ backgroundColor: cat.color }}
                        onClick={() => setSearchQuery(cat.title)}
                      >
                        <div className="browse-card-title">{cat.title}</div>
                        <div className="browse-card-icon">
                          <RenderIcon name={cat.icon} size={34} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* PLAYLIST DETAIL VIEW */}
          {currentNav.view === 'playlist' && activePlaylistDetail && (
            <section className="view-section active">
              <div className="playlist-hero">
                <div className={`playlist-hero-art ${activePlaylistDetail.art}`}>
                  <RenderIcon name={activePlaylistDetail.icon} size={72} />
                </div>
                <div className="playlist-hero-meta">
                  <span className="playlist-type-label">{activePlaylistDetail.type}</span>
                  <h1
                    className={`playlist-hero-title ${activePlaylistDetail.is_custom ? 'editable' : ''}`}
                    title={activePlaylistDetail.is_custom ? 'Click to rename playlist' : undefined}
                    onClick={() => {
                      if (activePlaylistDetail.is_custom) {
                        setEditPlaylistName(activePlaylistDetail.name);
                        setEditPlaylistDesc(activePlaylistDetail.description || '');
                        setShowEditPlaylistModal(true);
                      }
                    }}
                  >
                    {activePlaylistDetail.name}
                  </h1>
                  <p className="playlist-hero-desc">{activePlaylistDetail.description}</p>
                  <div className="playlist-hero-stats">
                    <span className="spotify-owner-badge">
                      <SpotifyLogo />
                    </span>
                    <strong>Spotify</strong>
                    <span>•</span>
                    <span>
                      {activePlaylistDetail.tracks.length} song
                      {activePlaylistDetail.tracks.length === 1 ? '' : 's'}
                    </span>
                    <span>•</span>
                    <span>
                      {Math.round(
                        activePlaylistDetail.tracks.reduce((sum, t) => sum + t.duration, 0) / 60
                      )}{' '}
                      min
                    </span>
                  </div>
                </div>
              </div>

              <div className="playlist-action-bar">
                <button
                  className="big-green-play-btn"
                  title={activePlayingPlaylistId === activePlaylistDetail.id && isPlaying ? 'Pause' : 'Play'}
                  onClick={() => playPlaylist(activePlaylistDetail.id, false)}
                >
                  {activePlayingPlaylistId === activePlaylistDetail.id && isPlaying ? (
                    <Pause size={22} fill="currentColor" />
                  ) : (
                    <Play size={22} fill="currentColor" />
                  )}
                </button>
                <button
                  className="action-icon-btn"
                  title="Shuffle"
                  onClick={() => playPlaylist(activePlaylistDetail.id, true)}
                >
                  <Shuffle size={24} />
                </button>
                <button
                  className={`action-icon-btn ${activePlaylistDetail.is_saved ? 'active' : ''}`}
                  title="Save to Your Library"
                  onClick={() => handleToggleSavePlaylist(activePlaylistDetail.id)}
                >
                  <Heart size={24} fill={activePlaylistDetail.is_saved ? 'currentColor' : 'none'} />
                </button>
                {activePlaylistDetail.is_custom && (
                  <button
                    className="action-icon-btn"
                    title="Delete playlist"
                    onClick={() => handleDeletePlaylist(activePlaylistDetail.id)}
                  >
                    <Trash2 size={22} />
                  </button>
                )}
              </div>

              <div className="tracklist-table">
                <div className="tracklist-header">
                  <div className="col-num">#</div>
                  <div className="col-title">Title</div>
                  <div className="col-album">Album</div>
                  <div className="col-like" />
                  <div className="col-duration">
                    <Clock size={15} />
                  </div>
                </div>
                <div className="tracklist-body">
                  {activePlaylistDetail.tracks.length === 0 ? (
                    <div style={{ padding: '32px 16px', color: 'var(--text-subdued)' }}>
                      No songs in this playlist yet.
                    </div>
                  ) : (
                    activePlaylistDetail.tracks.map((track, idx) => {
                      const isCurrent = currentTrack && currentTrack.id === track.id;
                      const isLiked = likedIds.has(track.id);
                      return (
                        <div
                          key={track.id}
                          className={`track-row ${isCurrent ? 'playing' : ''}`}
                          onClick={() => playQueueAt(activePlaylistDetail.tracks, idx, activePlaylistDetail.id)}
                        >
                          <div className="col-num">
                            <span className="track-num-text">
                              {isCurrent && isPlaying ? <Volume2 size={14} /> : idx + 1}
                            </span>
                            <Play size={14} fill="currentColor" className="track-num-play" />
                          </div>
                          <div className="col-title">
                            <div className={`track-row-art ${track.art}`}>
                              <RenderIcon name={track.icon} size={16} />
                            </div>
                            <div className="track-row-text">
                              <div className="track-row-name">{track.title}</div>
                              <div className="track-row-artist">{track.artist}</div>
                            </div>
                          </div>
                          <div className="col-album">{track.album}</div>
                          <div className="col-like">
                            <div className="row-actions-group">
                              <button
                                className="row-action-btn"
                                title="Add to playlist"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAddToPlaylistTrack(track);
                                }}
                              >
                                <Plus size={15} />
                              </button>
                              <button
                                className={`row-like-btn ${isLiked ? 'liked' : ''}`}
                                title="Save to Liked Songs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleLike(track.id);
                                }}
                              >
                                <Heart size={15} fill={isLiked ? 'currentColor' : 'none'} />
                              </button>
                              {activePlaylistDetail.is_custom && (
                                <button
                                  className="row-action-btn"
                                  title="Remove from playlist"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveTrackFromPlaylist(activePlaylistDetail.id, track.id);
                                  }}
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                          <div className="col-duration">{formatTime(track.duration)}</div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </section>
          )}
        </main>

        {/* Right Panel: Now Playing & Queue */}
        {showRightPanel && currentTrack && (
          <aside className="right-panel">
            <div className="right-panel-header">
              <div className="right-panel-tabs">
                <button
                  className={`right-tab-btn ${rightPanelTab === 'nowPlaying' ? 'active' : ''}`}
                  onClick={() => setRightPanelTab('nowPlaying')}
                >
                  Now Playing
                </button>
                <button
                  className={`right-tab-btn ${rightPanelTab === 'queue' ? 'active' : ''}`}
                  onClick={() => setRightPanelTab('queue')}
                >
                  Queue
                </button>
              </div>
              <button className="icon-circle-ghost" onClick={() => setShowRightPanel(false)} title="Close">
                <X size={16} />
              </button>
            </div>
            <div className="right-panel-content">
              {rightPanelTab === 'nowPlaying' && (
                <>
                  <div className={`np-cover ${currentTrack.art}`}>
                    <RenderIcon name={currentTrack.icon} size={64} />
                  </div>
                  <div className="np-meta-row">
                    <div className="np-titles">
                      <div className="np-track-title">{currentTrack.title}</div>
                      <div className="np-artist-name">{currentTrack.artist}</div>
                    </div>
                    <button
                      className={`like-button ${likedIds.has(currentTrack.id) ? 'liked' : ''}`}
                      onClick={() => handleToggleLike(currentTrack.id)}
                    >
                      <Heart size={18} fill={likedIds.has(currentTrack.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </>
              )}

              <div className="queue-section">
                <div className="queue-header">Next in queue</div>
                <div className="queue-list">
                  {queue.slice(currentTrackIndex + 1).length === 0 ? (
                    <div style={{ color: 'var(--text-subdued)', fontSize: 13 }}>End of queue</div>
                  ) : (
                    queue.slice(currentTrackIndex + 1).map((item, offset) => (
                      <div
                        key={`${item.id}-${offset}`}
                        className="queue-item"
                        onClick={() => {
                          setCurrentTrackIndex(currentTrackIndex + 1 + offset);
                          setIsPlaying(true);
                          setPlayNonce((n) => n + 1);
                        }}
                      >
                        <div className={`queue-thumb ${item.art}`}>
                          <RenderIcon name={item.icon} size={15} />
                        </div>
                        <div className="queue-info">
                          <div className="queue-title">{item.title}</div>
                          <div className="queue-artist">{item.artist}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Playback Bar */}
      <footer className="playback-bar">
        <div className="playback-left">
          <div
            className={`now-playing-cover ${currentTrack?.art || 'art-1'}`}
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setRightPanelTab('nowPlaying');
              setShowRightPanel(true);
            }}
          >
            <RenderIcon name={currentTrack?.icon || 'music'} size={22} />
          </div>
          <div className="now-playing-info">
            <div
              className="track-name"
              onClick={() => {
                setRightPanelTab('nowPlaying');
                setShowRightPanel(true);
              }}
            >
              {currentTrack?.title || 'Select a song'}
            </div>
            <div className="artist-name">{currentTrack?.artist || 'Spotify'}</div>
          </div>
          {currentTrack && (
            <button
              className={`like-button ${likedIds.has(currentTrack.id) ? 'liked' : ''}`}
              onClick={() => handleToggleLike(currentTrack.id)}
              title="Save to Liked Songs"
            >
              <Heart size={16} fill={likedIds.has(currentTrack.id) ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>

        <div className="playback-center">
          <div className="controls">
            <button
              className={`control-button ${isShuffle ? 'active' : ''}`}
              onClick={() => {
                setIsShuffle((s) => !s);
                showToast(!isShuffle ? 'Shuffle is on' : 'Shuffle is off');
              }}
              title="Enable shuffle (S)"
            >
              <Shuffle size={16} />
            </button>
            <button className="control-button" onClick={previousTrack} title="Previous (P)">
              <SkipBack size={18} fill="currentColor" />
            </button>
            <button className="play-pause-button" onClick={togglePlay} title="Play/Pause (Space)">
              {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            </button>
            <button className="control-button" onClick={nextTrack} title="Next (N)">
              <SkipForward size={18} fill="currentColor" />
            </button>
            <button
              className={`control-button ${repeatMode !== 0 ? 'active' : ''}`}
              onClick={() => {
                const nextMode = (repeatMode + 1) % 3;
                setRepeatMode(nextMode);
                showToast(nextMode === 0 ? 'Repeat off' : nextMode === 1 ? 'Repeat all' : 'Repeat one');
              }}
              title="Enable repeat (R)"
            >
              <Repeat size={16} />
              {repeatMode === 2 && <span className="repeat-one-badge">1</span>}
            </button>
          </div>

          <div className="playback-progress">
            <span className="progress-time">{formatTime(currentTime)}</span>
            <div
              className="progress-bar-container"
              ref={progressRef}
              onMouseDown={(e) => {
                isDraggingProgress.current = true;
                if (progressRef.current && effectiveDuration) {
                  const rect = progressRef.current.getBoundingClientRect();
                  const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const nextTime = pct * effectiveDuration;
                  if (audioRef.current && audioRef.current.duration) {
                    audioRef.current.currentTime = nextTime;
                  }
                  setCurrentTime(nextTime);
                }
              }}
            >
              <div className="progress-bar-bg">
                <div className="progress-bar" style={{ width: `${progressPct}%` }}>
                  <div className="progress-handle" />
                </div>
              </div>
            </div>
            <span className="progress-time">{formatTime(duration || currentTrack?.duration)}</span>
          </div>
        </div>

        <div className="playback-right">
          <button
            className={`control-button ${showRightPanel && rightPanelTab === 'nowPlaying' ? 'active' : ''}`}
            onClick={() => {
              if (showRightPanel && rightPanelTab === 'nowPlaying') setShowRightPanel(false);
              else {
                setRightPanelTab('nowPlaying');
                setShowRightPanel(true);
              }
            }}
            title="Now Playing view"
          >
            <PanelRight size={17} />
          </button>
          <button className="control-button" onClick={() => setShowLyricsModal(true)} title="Lyrics">
            <Mic2 size={17} />
          </button>
          <button
            className={`control-button ${showRightPanel && rightPanelTab === 'queue' ? 'active' : ''}`}
            onClick={() => {
              if (showRightPanel && rightPanelTab === 'queue') setShowRightPanel(false);
              else {
                setRightPanelTab('queue');
                setShowRightPanel(true);
              }
            }}
            title="Queue"
          >
            <ListMusic size={17} />
          </button>
          <button className="control-button" onClick={toggleMute} title="Mute (M)">
            {isMuted || volume === 0 ? (
              <VolumeX size={17} />
            ) : volume < 0.5 ? (
              <Volume1 size={17} />
            ) : (
              <Volume2 size={17} />
            )}
          </button>
          <div
            className="volume-bar-container"
            ref={volumeRef}
            onMouseDown={(e) => {
              isDraggingVolume.current = true;
              if (volumeRef.current) {
                const rect = volumeRef.current.getBoundingClientRect();
                const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                setVolume(pct);
                if (pct > 0) lastVolumeRef.current = pct;
                setIsMuted(pct === 0);
              }
            }}
          >
            <div className="volume-bar-bg">
              <div className="volume-bar" style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}>
                <div className="volume-handle" />
              </div>
            </div>
          </div>
          <button
            className="control-button"
            onClick={() => {
              if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
              else document.exitFullscreen().catch(() => {});
            }}
            title="Full screen"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </footer>

      {/* Lyrics Modal */}
      {showLyricsModal && currentTrack && (
        <div className="lyrics-modal" onClick={() => setShowLyricsModal(false)}>
          <div className="lyrics-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="lyrics-modal-header">
              <div>
                <h3>{currentTrack.title}</h3>
                <p>{currentTrack.artist}</p>
              </div>
              <button className="icon-circle-ghost" onClick={() => setShowLyricsModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="lyrics-body">
              {`♪ ${currentTrack.title} — ${currentTrack.artist} ♪\n\nTurning up the midnight lights,\nChasing echoes through the sound.\nEvery beat feels just right,\nWhen the rhythm pulls us down.\n\n(Instrumental break)\n\nLet the melody carry on,\nFrom the dusk until the dawn.`}
            </div>
          </div>
        </div>
      )}

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="spotify-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create playlist</h3>
              <button className="icon-circle-ghost" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreatePlaylist}>
              <label className="modal-label" htmlFor="newPlaylistName">
                Playlist name
              </label>
              <input
                id="newPlaylistName"
                type="text"
                className="modal-input"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                maxLength={40}
                required
                autoFocus
              />
              <label className="modal-label" htmlFor="newPlaylistDesc">
                Description (optional)
              </label>
              <input
                id="newPlaylistDesc"
                type="text"
                className="modal-input"
                placeholder="Add an optional description"
                value={newPlaylistDesc}
                onChange={(e) => setNewPlaylistDesc(e.target.value)}
                maxLength={80}
              />
              <div className="modal-actions">
                <button type="button" className="modal-cancel-btn" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="modal-save-btn">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add to Playlist Modal */}
      {addToPlaylistTrack && (
        <div className="modal-backdrop" onClick={() => setAddToPlaylistTrack(null)}>
          <div className="spotify-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add &ldquo;{addToPlaylistTrack.title}&rdquo; to playlist</h3>
              <button className="icon-circle-ghost" onClick={() => setAddToPlaylistTrack(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="notif-list">
              {playlists
                .filter((p) => p.id !== 'liked')
                .map((pl) => (
                  <div
                    key={pl.id}
                    className="notif-item"
                    onClick={() => handleAddTrackToPlaylist(pl.id, addToPlaylistTrack)}
                  >
                    <div className={`search-song-thumb ${pl.art}`}>
                      <RenderIcon name={pl.icon} size={16} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="search-song-title">{pl.name}</div>
                      <div className="search-song-artist">{pl.track_count} songs</div>
                    </div>
                    <Plus size={16} />
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Playlist Modal */}
      {showEditPlaylistModal && (
        <div className="modal-backdrop" onClick={() => setShowEditPlaylistModal(false)}>
          <div className="spotify-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit details</h3>
              <button className="icon-circle-ghost" onClick={() => setShowEditPlaylistModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdatePlaylist}>
              <label className="modal-label" htmlFor="editPlaylistName">
                Playlist name
              </label>
              <input
                id="editPlaylistName"
                type="text"
                className="modal-input"
                value={editPlaylistName}
                onChange={(e) => setEditPlaylistName(e.target.value)}
                maxLength={40}
                required
                autoFocus
              />
              <label className="modal-label" htmlFor="editPlaylistDesc">
                Description
              </label>
              <input
                id="editPlaylistDesc"
                type="text"
                className="modal-input"
                value={editPlaylistDesc}
                onChange={(e) => setEditPlaylistDesc(e.target.value)}
                maxLength={80}
              />
              <div className="modal-actions">
                <button type="button" className="modal-cancel-btn" onClick={() => setShowEditPlaylistModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="modal-save-btn">
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <div className="toast">{toast}</div>}

      {/* Audio Element */}
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={() => {
          if (!isDraggingProgress.current && audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration);
        }}
        onError={() => setUseFallbackTimer(true)}
        onEnded={handleTrackEnded}
      />
    </div>
  );
}
