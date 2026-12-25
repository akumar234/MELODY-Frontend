import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/main.css';
import SongCard from '../components/SongCard';
import AudioVisualizer from '../components/AudioVisualizer';
import { ensureAudioGraph } from '../hooks/useAudioVisualizer';
import {
  PLACEHOLDER_COVER,
  createAlbum,
  fetchArtistAlbums,
  fetchArtistSongs,
  normalizeImageUrl,
  normalizeSong,
  uploadMusic,
} from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function ArtistPage() {
  const navigate = useNavigate();
  const { user, checking, logout } = useAuth();

  const audioRef = useRef(null);
  const coverWrapRef = useRef(null);

  const [tab, setTab] = useState('overview'); // 'overview' | 'upload' | 'songs' | 'album'
  const [menuOpen, setMenuOpen] = useState(false);

  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Upload form state
  const [songTitle, setSongTitle] = useState('');
  const [musicFile, setMusicFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [targetAlbumId, setTargetAlbumId] = useState('');
  const [uploading, setUploading] = useState(false);

  // Album form state
  const [albumTitle, setAlbumTitle] = useState('');
  const [selectedSongIds, setSelectedSongIds] = useState([]);
  const [creatingAlbum, setCreatingAlbum] = useState(false);

  // Preview playback + visualizer state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const loadArtistData = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [songsRes, albumsRes] = await Promise.all([
        fetchArtistSongs(),
        fetchArtistAlbums(),
      ]);
      setSongs((songsRes.musics || []).map((m, idx) => normalizeSong(m, idx)));
      setAlbums(albumsRes.albums || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load artist studio data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!checking && (!user || user.role !== 'artist')) {
      navigate('/', { replace: true });
    }
  }, [checking, user, navigate]);

  useEffect(() => {
    if (user?.role === 'artist') {
      loadArtistData();
    }
  }, [user?.role, loadArtistData]);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return undefined;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnded = () => setPlaying(false);
    a.addEventListener('play', onPlay);
    a.addEventListener('pause', onPause);
    a.addEventListener('ended', onEnded);
    return () => {
      a.removeEventListener('play', onPlay);
      a.removeEventListener('pause', onPause);
      a.removeEventListener('ended', onEnded);
    };
  }, []);

  const handleImagePick = (e) => {
    const file = e.target.files?.[0] || null;
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : '');
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');

    if (!songTitle.trim() || !musicFile || !imageFile) {
      setErrorMsg('Please provide a song title, audio file, and cover image.');
      return;
    }

    const fd = new FormData();
    fd.append('title', songTitle.trim());
    fd.append('music', musicFile);
    fd.append('image', imageFile);
    if (targetAlbumId) fd.append('albumId', targetAlbumId);

    setUploading(true);
    try {
      await uploadMusic(fd);
      setStatusMsg(`Uploaded "${songTitle.trim()}" successfully!`);
      setSongTitle('');
      setMusicFile(null);
      setImageFile(null);
      setImagePreview('');
      setTargetAlbumId('');
      e.target.reset();
      await loadArtistData();
      setTab('songs');
    } catch (err) {
      setErrorMsg(err.message || 'Music upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    setErrorMsg('');

    if (!albumTitle.trim()) {
      setErrorMsg('Please enter an album title.');
      return;
    }

    setCreatingAlbum(true);
    try {
      await createAlbum({ title: albumTitle.trim(), musics: selectedSongIds });
      setStatusMsg(`Album "${albumTitle.trim()}" created successfully!`);
      setAlbumTitle('');
      setSelectedSongIds([]);
      await loadArtistData();
      setTab('overview');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create album.');
    } finally {
      setCreatingAlbum(false);
    }
  };

  const toggleSongSelection = (id) => {
    setSelectedSongIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const playSong = async (idx) => {
    const a = audioRef.current;
    const target = songs[idx];
    if (!a || !target) return;

    setCurrentIndex(idx);
    a.crossOrigin = 'anonymous';
    a.src = target.audio;
    a.load();
    ensureAudioGraph(a);
    try {
      await a.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  };

  const togglePlay = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (!a.src && songs.length) {
      playSong(0);
      return;
    }
    ensureAudioGraph(a);
    if (a.paused) {
      await a.play().catch(() => {});
    } else {
      a.pause();
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleImgError = (e) => {
    if (e.currentTarget.src !== PLACEHOLDER_COVER) {
      e.currentTarget.src = PLACEHOLDER_COVER;
    }
  };

  const activeSong = songs[currentIndex] || null;

  return (
    <div className="main-root">
      <div className="background">
        <div className="glow one"></div>
        <div className="glow two"></div>
      </div>

      <div className="app">
        <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
          <Link to="/" className="logo">
            Melo<span>dy.</span>
          </Link>

          <p className="menu-label">Artist Studio</p>
          <a
            href="#overview"
            className={`menu-link ${tab === 'overview' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setTab('overview');
            }}
          >
            <span className="menu-icon">⌂</span> Overview
          </a>
          <a
            href="#upload"
            className={`menu-link ${tab === 'upload' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setTab('upload');
            }}
          >
            <span className="menu-icon">↑</span> Upload Music
          </a>
          <a
            href="#songs"
            className={`menu-link ${tab === 'songs' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setTab('songs');
            }}
          >
            <span className="menu-icon">♫</span> My Songs
          </a>
          <a
            href="#album"
            className={`menu-link ${tab === 'album' ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setTab('album');
            }}
          >
            <span className="menu-icon">◉</span> Create Album
          </a>

          <div className="sidebar-bottom">
            <h4>🎙 Artist Portal</h4>
            <p>Upload tracks, build albums, and test your beat-reactive visualizer.</p>
          </div>
        </aside>

        <main className="main-content">
          <div className="topbar">
            <button
              className="menu-button"
              onClick={() => setMenuOpen((v) => !v)}
            >
              ☰
            </button>
            <div>
              <h2 style={{ fontSize: '20px' }}>
                Artist Studio — <span style={{ color: '#c084fc' }}>{user?.username}</span>
              </h2>
            </div>
            <div className="profile-area">
              <button className="premium-btn" onClick={loadArtistData}>
                ↻ Refresh
              </button>
              <button className="logout-btn" onClick={handleLogout}>
                Logout
              </button>
            </div>
          </div>

          {(statusMsg || errorMsg) && (
            <div className={`status-banner ${errorMsg ? 'error' : ''}`}>
              <span>{errorMsg || statusMsg}</span>
              <button
                className="banner-btn"
                onClick={() => {
                  setStatusMsg('');
                  setErrorMsg('');
                }}
              >
                Dismiss
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <>
              <div className="artist-stats">
                <div className="stat-card">
                  <span>Total Uploaded Songs</span>
                  <strong>{songs.length}</strong>
                </div>
                <div className="stat-card">
                  <span>Total Albums</span>
                  <strong>{albums.length}</strong>
                </div>
                <div className="stat-card">
                  <span>Account Role</span>
                  <strong style={{ fontSize: '22px', textTransform: 'uppercase' }}>
                    {user?.role || 'artist'}
                  </strong>
                </div>
              </div>

              {activeSong && (
                <div className="artist-panel">
                  <h2>Live Beat &amp; Frequency Preview — {activeSong.title}</h2>
                  <div className="player-cover-wrap" ref={coverWrapRef} style={{ maxWidth: 160, margin: '0 0 18px' }}>
                    <div className="cover-glow"></div>
                    <img
                      className="player-cover"
                      src={activeSong.image}
                      alt={activeSong.title}
                      onError={handleImgError}
                    />
                  </div>
                  <AudioVisualizer
                    audioRef={audioRef}
                    playing={playing}
                    coverTargetRef={coverWrapRef}
                  />
                  <div className="big-player-controls">
                    <button className="big-play" onClick={togglePlay}>
                      {playing ? 'Ⅱ' : '▶'}
                    </button>
                  </div>
                </div>
              )}

              <div className="artist-panel">
                <h2>My Albums ({albums.length})</h2>
                {albums.length ? (
                  <div className="album-grid">
                    {albums.map((alb) => (
                      <div className="album-card" key={alb._id}>
                        <div className="album-art">
                          {alb.musics?.[0]?.image ? (
                            <img
                              src={normalizeImageUrl(alb.musics[0].image)}
                              alt={alb.title}
                              onError={handleImgError}
                            />
                          ) : (
                            '💿'
                          )}
                        </div>
                        <h3>{alb.title}</h3>
                        <p>{alb.musics?.length || 0} songs</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: '#9e93b3', fontSize: '13px' }}>
                    No albums created yet. Head to Create Album to group your tracks.
                  </p>
                )}
              </div>
            </>
          )}

          {tab === 'upload' && (
            <div className="artist-panel">
              <h2>Upload New Track</h2>
              <form className="artist-form" onSubmit={handleUploadSubmit}>
                <div className="artist-field">
                  <label htmlFor="songTitle">Song Title</label>
                  <input
                    id="songTitle"
                    type="text"
                    placeholder="Enter song title"
                    value={songTitle}
                    onChange={(e) => setSongTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="artist-field">
                  <label>Audio File (MP3, WAV)</label>
                  <div className="file-picker">
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={(e) => setMusicFile(e.target.files?.[0] || null)}
                      required
                    />
                    {musicFile && (
                      <span style={{ fontSize: '12px', color: '#c084fc' }}>
                        {musicFile.name}
                      </span>
                    )}
                  </div>
                </div>

                <div className="artist-field">
                  <label>Cover Image (JPG, PNG, WEBP)</label>
                  <div className="file-picker">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImagePick}
                      required
                    />
                    {imagePreview && (
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="preview-thumb"
                      />
                    )}
                  </div>
                </div>

                {albums.length > 0 && (
                  <div className="artist-field">
                    <label htmlFor="albumSelect">Add to Album (Optional)</label>
                    <select
                      id="albumSelect"
                      value={targetAlbumId}
                      onChange={(e) => setTargetAlbumId(e.target.value)}
                    >
                      <option value="">None</option>
                      {albums.map((alb) => (
                        <option key={alb._id} value={alb._id}>
                          {alb.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={uploading}
                >
                  {uploading ? 'Uploading to ImageKit...' : 'Upload Song'}
                </button>
              </form>
            </div>
          )}

          {tab === 'songs' && (
            <div className="artist-panel">
              <h2>My Uploaded Songs ({songs.length})</h2>
              {loading ? (
                <p style={{ color: '#9e93b3' }}>Loading your songs...</p>
              ) : songs.length ? (
                <>
                  {activeSong && (
                    <div style={{ marginBottom: '26px' }}>
                      <p style={{ marginBottom: '10px', color: '#c084fc', fontSize: '13px' }}>
                        Now Previewing: <strong>{activeSong.title}</strong>
                      </p>
                      <AudioVisualizer
                        audioRef={audioRef}
                        playing={playing}
                        coverTargetRef={coverWrapRef}
                      />
                    </div>
                  )}
                  <div className="song-grid">
                    {songs.map((item, idx) => (
                      <SongCard
                        key={item.id}
                        song={item}
                        liked={false}
                        onPlay={() => playSong(idx)}
                        onFavorite={(e) => e.stopPropagation()}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <p style={{ color: '#9e93b3', fontSize: '13px' }}>
                  You haven&apos;t uploaded any songs yet. Click Upload Music to add your first track!
                </p>
              )}
            </div>
          )}

          {tab === 'album' && (
            <div className="artist-panel">
              <h2>Create New Album</h2>
              <form className="artist-form" onSubmit={handleCreateAlbum}>
                <div className="artist-field">
                  <label htmlFor="albumTitle">Album Title</label>
                  <input
                    id="albumTitle"
                    type="text"
                    placeholder="Enter album title"
                    value={albumTitle}
                    onChange={(e) => setAlbumTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="artist-field">
                  <label>Select Songs for Album</label>
                  {songs.length ? (
                    <div className="song-select-list">
                      {songs.map((s) => (
                        <label key={s.id} className="song-check-item">
                          <input
                            type="checkbox"
                            checked={selectedSongIds.includes(s._id)}
                            onChange={() => toggleSongSelection(s._id)}
                          />
                          <span>{s.title}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#9e93b3', fontSize: '12px' }}>
                      Upload songs first to attach them to an album.
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="primary-action-btn"
                  disabled={creatingAlbum}
                >
                  {creatingAlbum ? 'Creating...' : 'Create Album'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      <audio ref={audioRef} crossOrigin="anonymous" preload="metadata" />
    </div>
  );
}
