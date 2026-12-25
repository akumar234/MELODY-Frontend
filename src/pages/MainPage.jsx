import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/main.css';
import SongCard from '../components/SongCard';
import ReleaseCard from '../components/ReleaseCard';
import AudioVisualizer from '../components/AudioVisualizer';
import { ensureAudioGraph } from '../hooks/useAudioVisualizer';
import {
  PLACEHOLDER_COVER,
  fetchAlbumById,
  fetchAllAlbums,
  fetchAllMusic,
  normalizeImageUrl,
  normalizeSong,
} from '../api/api';
import { useAuth } from '../context/AuthContext';

const SAMPLE_SONGS = [
  {
    id: 'sample-0',
    title: 'Dreams',
    artist: 'Alex Morgan',
    genre: 'Pop',
    image: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=500',
    audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 'sample-1',
    title: 'Night Changes',
    artist: 'Sarah Smith',
    genre: 'Chill',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500',
    audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  },
  {
    id: 'sample-2',
    title: 'Lost In Music',
    artist: 'James Wilson',
    genre: 'Rock',
    image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=500',
    audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  },
  {
    id: 'sample-3',
    title: 'Midnight Vibes',
    artist: 'Emma Rose',
    genre: 'Hip Hop',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500',
    audio: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
    uri: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
  },
];

export default function MainPage() {
  const handleImgError = (e) => {
    if (e.currentTarget.src !== PLACEHOLDER_COVER) {
      e.currentTarget.src = PLACEHOLDER_COVER;
    }
  };
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const audioRef = useRef(null);
  const coverWrapRef = useRef(null);
  const corsFallbackTriedRef = useRef(false);

  const [songs, setSongs] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [loadingMusic, setLoadingMusic] = useState(true);
  const [musicError, setMusicError] = useState('');
  const [usingSamples, setUsingSamples] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [page, setPage] = useState('home');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState('0:00');
  const [duration, setDuration] = useState('0:00');
  const [menuOpen, setMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('melodyFavorites') || '[]');
    } catch {
      return [];
    }
  });

  const loadLibrary = useCallback(async () => {
    setLoadingMusic(true);
    setMusicError('');
    try {
      const data = await fetchAllMusic();
      const fetched = (data.musics || []).map((m, idx) => normalizeSong(m, idx));
      setSongs(fetched);
      setUsingSamples(false);
      setCurrentIndex(0);
    } catch (err) {
      setMusicError(err.message || 'Unable to connect to Melody backend.');
    } finally {
      setLoadingMusic(false);
    }
  }, []);

  const loadAlbums = useCallback(async () => {
    if (user?.role !== 'user') {
      setAlbums([]);
      return;
    }
    try {
      const data = await fetchAllAlbums();
      setAlbums(data.albums || []);
    } catch {
      setAlbums([]);
    }
  }, [user?.role]);

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  useEffect(() => {
    loadAlbums();
  }, [loadAlbums]);

  const activeSongList = useMemo(() => {
    if (selectedAlbum?.musics?.length) {
      return selectedAlbum.musics.map((m, idx) => normalizeSong(m, idx));
    }
    return songs;
  }, [selectedAlbum, songs]);

  const song = activeSongList[currentIndex] || {
    id: 'empty',
    title: 'Select a Song',
    artist: 'Melody Player',
    image: PLACEHOLDER_COVER,
    audio: '',
  };

  const songsToShow = useMemo(
    () =>
      activeSongList.filter((s) => {
        const matchesFilter =
          filter === 'All' ||
          (filter === 'Favorites' ? favorites.includes(s.id) : s.genre === filter);
        const matchesSearch = `${s.title} ${s.artist}`
          .toLowerCase()
          .includes(search.toLowerCase());
        return matchesFilter && matchesSearch;
      }),
    [activeSongList, filter, favorites, search]
  );

  const uniqueArtists = useMemo(() => {
    const map = new Map();
    songs.forEach((s) => {
      if (s.artist && !map.has(s.artist)) {
        map.set(s.artist, { name: s.artist, image: s.image });
      }
    });
    return Array.from(map.values()).slice(0, 5);
  }, [songs]);

  const fmt = (n) => {
    if (!Number.isFinite(n)) return '0:00';
    return Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  };

  const playSong = async (i) => {
    const a = audioRef.current;
    const target = activeSongList[i];
    if (!a || !target || !target.audio) return;

    corsFallbackTriedRef.current = false;
    setCurrentIndex(i);
    setPage('player');

    a.crossOrigin = 'anonymous';
    a.src = target.audio;
    a.load();
    ensureAudioGraph(a);

    try {
      await a.play();
      setPlaying(true);
    } catch (e) {
      setPlaying(false);
      console.warn('Playback could not start', e);
    }
  };

  const togglePlay = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (!a.src) {
      if (activeSongList.length > 0) {
        playSong(0);
      }
      return;
    }
    ensureAudioGraph(a);
    if (a.paused) {
      try {
        await a.play();
        setPlaying(true);
      } catch (e) {
        console.warn(e);
      }
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  const nextSong = useCallback(() => {
    if (!activeSongList.length) return;
    playSong((currentIndex + 1) % activeSongList.length);
  }, [activeSongList.length, currentIndex]);

  const previousSong = () => {
    if (!activeSongList.length) return;
    const a = audioRef.current;
    if (a && a.currentTime > 3) {
      a.currentTime = 0;
      return;
    }
    playSong((currentIndex - 1 + activeSongList.length) % activeSongList.length);
  };

  const toggleFavorite = (id) =>
    setFavorites((old) => {
      const next = old.includes(id) ? old.filter((x) => x !== id) : [...old, id];
      localStorage.setItem('melodyFavorites', JSON.stringify(next));
      return next;
    });

  const openAlbum = async (albumId) => {
    try {
      const data = await fetchAlbumById(albumId);
      setSelectedAlbum(data.album);
      setCurrentIndex(0);
      setFilter('All');
      document.getElementById('trending')?.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      setMusicError(err.message || 'Could not load album details.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const loadSampleFallback = () => {
    setSongs(SAMPLE_SONGS);
    setUsingSamples(true);
    setMusicError('');
    setCurrentIndex(0);
  };

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return undefined;

    const time = () => {
      setCurrentTime(fmt(a.currentTime));
      setDuration(fmt(a.duration));
      setProgress(a.duration ? (100 * a.currentTime) / a.duration : 0);
    };
    const ended = () => nextSong();
    const pause = () => setPlaying(false);
    const play = () => setPlaying(true);
    const onError = () => {
      if (!corsFallbackTriedRef.current && song?.uri && a.crossOrigin) {
        corsFallbackTriedRef.current = true;
        a.removeAttribute('crossorigin');
        a.src = song.uri;
        a.load();
        a.play().catch(() => setPlaying(false));
      } else {
        setPlaying(false);
      }
    };

    a.addEventListener('timeupdate', time);
    a.addEventListener('ended', ended);
    a.addEventListener('pause', pause);
    a.addEventListener('play', play);
    a.addEventListener('error', onError);

    return () => {
      a.removeEventListener('timeupdate', time);
      a.removeEventListener('ended', ended);
      a.removeEventListener('pause', pause);
      a.removeEventListener('play', play);
      a.removeEventListener('error', onError);
    };
  }, [nextSong, song?.uri]);

  const genres = useMemo(() => {
    const set = new Set(['All']);
    activeSongList.forEach((s) => {
      if (s.genre) set.add(s.genre);
    });
    return Array.from(set);
  }, [activeSongList]);

  const isLiked = favorites.includes(song.id);

  return (
    <div className="main-root">
      <div className="background">
        <div className="glow one"></div>
        <div className="glow two"></div>
      </div>

      <div className="app">
        <aside className={`sidebar ${menuOpen ? 'open' : ''}`} id="sidebar">
          <Link to="/" className="logo" id="logoHome">
            Melo<span>dy.</span>
          </Link>

          <p className="menu-label">Menu</p>
          <a
            href="#home"
            className={`menu-link ${page === 'home' && filter !== 'Favorites' ? 'active' : ''}`}
            id="homeLink"
            onClick={(e) => {
              e.preventDefault();
              setPage('home');
              setFilter('All');
              setSelectedAlbum(null);
            }}
          >
            <span className="menu-icon">⌂</span> Home
          </a>
          <a
            href="#trending"
            className="menu-link"
            id="discoverLink"
            onClick={(e) => {
              e.preventDefault();
              setPage('home');
              document.getElementById('trending')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <span className="menu-icon">✧</span> Discover
          </a>
          <a
            href="#releases"
            className="menu-link"
            id="releasesLink"
            onClick={(e) => {
              e.preventDefault();
              setPage('home');
              document.getElementById('releases')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <span className="menu-icon">▣</span> New Releases
          </a>
          {albums.length > 0 && (
            <a
              href="#albums"
              className="menu-link"
              onClick={(e) => {
                e.preventDefault();
                setPage('home');
                document.getElementById('albums')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <span className="menu-icon">◉</span> Albums
            </a>
          )}

          <p className="menu-label">Your Library</p>
          <a
            href="#favorites"
            className={`menu-link ${filter === 'Favorites' ? 'active' : ''}`}
            id="favoritesLink"
            onClick={(e) => {
              e.preventDefault();
              setPage('home');
              setFilter('Favorites');
            }}
          >
            <span className="menu-icon">♡</span> Favorites
          </a>
          <a
            href="#artists"
            className="menu-link"
            id="artistsLink"
            onClick={(e) => {
              e.preventDefault();
              setPage('home');
              document.getElementById('artists')?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <span className="menu-icon">♬</span> Artists
          </a>

          {user?.role === 'artist' && (
            <Link to="/artist" className="menu-link">
              <span className="menu-icon">🎙</span> Artist Studio
            </Link>
          )}

          <div className="sidebar-bottom">
            <h4>🎧 Music is Life</h4>
            <p>
              {usingSamples
                ? 'Playing sample preview tracks. Upload songs from an Artist account to stream from backend.'
                : 'Connected to Melody backend with live beat & frequency visualizer.'}
            </p>
          </div>
        </aside>

        <main className="main-content">
          <div className="topbar" id="topbar">
            <button
              className="menu-button"
              id="menuButton"
              onClick={() => setMenuOpen((v) => !v)}
            >
              ☰
            </button>

            <div className="search-box">
              <span>⌕</span>
              <input
                type="text"
                id="searchInput"
                placeholder="Search songs, artists..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="profile-area">
              <button className="premium-btn" onClick={loadLibrary}>
                ↻ Sync Library
              </button>
              <div className="profile">
                <img
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100"
                  alt="Profile"
                />
                <span>{user ? user.username : 'Guest Listener'}</span>
              </div>
              {user ? (
                <button className="logout-btn" onClick={handleLogout}>
                  Logout
                </button>
              ) : (
                <Link
                  to="/"
                  className="logout-btn"
                  style={{ textDecoration: 'none' }}
                >
                  Login
                </Link>
              )}
            </div>
          </div>

          {(musicError || (!loadingMusic && songs.length === 0) || usingSamples) && (
            <div className={`status-banner ${musicError ? 'error' : ''}`}>
              <span>
                {musicError
                  ? `Backend connection issue: ${musicError}`
                  : usingSamples
                  ? 'Previewing sample tracks (database currently has no uploaded songs).'
                  : 'No songs uploaded to the backend database yet.'}
              </span>
              <div className="status-banner-actions">
                <button className="banner-btn" onClick={loadLibrary}>
                  Retry Backend
                </button>
                {!usingSamples && (
                  <button className="banner-btn" onClick={loadSampleFallback}>
                    Load Demo Tracks
                  </button>
                )}
              </div>
            </div>
          )}

          <div id="homePage" style={{ display: page === 'home' ? 'block' : 'none' }}>
            <section className="hero-banner" id="home">
              <div className="hero-text">
                <div className="hero-tag">✦ MELODY EXCLUSIVE</div>
                <h1>
                  Music For
                  <br />
                  Your <span>Moments.</span>
                </h1>
                <p>
                  Discover fresh sounds, explore your favorite artists and
                  experience real-time beat &amp; frequency visualization.
                </p>
                <div className="hero-actions">
                  <button
                    className="play-featured"
                    id="featuredPlay"
                    onClick={() => {
                      if (activeSongList.length > 0) playSong(0);
                    }}
                  >
                    ▶ Play Music
                  </button>
                  <button
                    className="explore-btn"
                    id="exploreBtn"
                    onClick={() =>
                      document
                        .getElementById('trending')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                  >
                    Explore Music
                  </button>
                </div>
              </div>
            </section>

            <section className="section" id="trending">
              <div className="section-heading">
                <h2>
                  {selectedAlbum ? (
                    <>
                      Album: <span>{selectedAlbum.title}</span>
                    </>
                  ) : (
                    <>
                      Trending <span>Right Now</span>
                    </>
                  )}
                </h2>
                {selectedAlbum ? (
                  <button
                    className="banner-btn"
                    onClick={() => {
                      setSelectedAlbum(null);
                      setCurrentIndex(0);
                    }}
                  >
                    ← All Songs
                  </button>
                ) : (
                  <a href="#trending" id="allSongsLink">
                    {activeSongList.length} Tracks
                  </a>
                )}
              </div>

              <div className="filters">
                {genres.map((g) => (
                  <button
                    key={g}
                    className={`filter-btn ${filter === g ? 'active' : ''}`}
                    onClick={() => setFilter(g)}
                  >
                    {g}
                  </button>
                ))}
                <button
                  className={`filter-btn ${filter === 'Favorites' ? 'active' : ''}`}
                  onClick={() => setFilter('Favorites')}
                >
                  Favorites
                </button>
              </div>

              <div className="song-grid">
                {loadingMusic ? (
                  <div className="empty-state" style={{ display: 'block' }}>
                    Loading music from Melody backend...
                  </div>
                ) : songsToShow.length ? (
                  songsToShow.map((item) => (
                    <SongCard
                      key={item.id}
                      song={item}
                      liked={favorites.includes(item.id)}
                      onPlay={() =>
                        playSong(activeSongList.findIndex((s) => s.id === item.id))
                      }
                      onFavorite={(e) => {
                        e.stopPropagation();
                        toggleFavorite(item.id);
                      }}
                    />
                  ))
                ) : (
                  <div className="empty-state" style={{ display: 'block' }}>
                    No songs found. Try another search or upload tracks from an
                    Artist account.
                  </div>
                )}
              </div>
            </section>

            {albums.length > 0 && (
              <section className="section" id="albums">
                <div className="section-heading">
                  <h2>
                    Featured <span>Albums</span>
                  </h2>
                  <span>{albums.length} Albums</span>
                </div>
                <div className="album-grid">
                  {albums.map((alb) => (
                    <div
                      key={alb._id}
                      className={`album-card ${selectedAlbum?._id === alb._id ? 'active' : ''}`}
                      onClick={() => openAlbum(alb._id)}
                    >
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
                      <p>
                        {alb.artist?.username || 'Artist'} •{' '}
                        {alb.musics?.length || 0} songs
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="section" id="artists">
              <div className="section-heading">
                <h2>
                  Popular <span>Artists</span>
                </h2>
                <a href="#artists">Featured</a>
              </div>
              <div className="artist-grid">
                {uniqueArtists.length > 0 ? (
                  uniqueArtists.map((art) => (
                    <div
                      className="artist-card"
                      key={art.name}
                      onClick={() => setSearch(art.name)}
                    >
                      <img
                        src={art.image || PLACEHOLDER_COVER}
                        alt={art.name}
                        onError={handleImgError}
                      />
                      <h3>{art.name}</h3>
                      <p>Melody Artist</p>
                    </div>
                  ))
                ) : (
                  <div className="empty-state" style={{ display: 'block' }}>
                    Artists appear here once tracks are loaded.
                  </div>
                )}
              </div>
            </section>

            <section className="section" id="releases">
              <div className="section-heading">
                <h2>
                  Fresh <span>Releases</span>
                </h2>
                <a href="#releases">Latest</a>
              </div>
              <div className="release-grid">
                {activeSongList.slice(0, 6).map((item, index) => (
                  <ReleaseCard
                    key={item.id}
                    song={item}
                    onPlay={() => playSong(index)}
                  />
                ))}
              </div>
            </section>
          </div>

          <section
            className={`player-page ${page === 'player' ? 'show' : ''}`}
            id="playerPage"
          >
            <div className="player-page-top">
              <button
                className="back-home"
                id="backHome"
                onClick={() => setPage('home')}
              >
                ← Back to Home
              </button>
              <span className="now-playing-label">NOW PLAYING</span>
            </div>

            <div className="player-page-content">
              <div
                className="player-page-bg"
                id="playerPageBg"
                style={{ backgroundImage: `url("${song.image}")` }}
              ></div>
              <div className="player-page-overlay"></div>

              <div className="player-layout">
                <div className="player-cover-wrap" ref={coverWrapRef}>
                  <div className="cover-glow"></div>
                  <img
                    className="player-cover"
                    id="bigCover"
                    src={song.image}
                    alt="Song cover"
                    onError={handleImgError}
                  />
                </div>

                <div className="player-details">
                  <div className="player-kicker">MELODY MUSIC PLAYER</div>
                  <h1 id="bigTitle">{song.title}</h1>
                  <p className="player-artist" id="bigArtist">
                    {song.artist}
                  </p>

                  <AudioVisualizer
                    audioRef={audioRef}
                    playing={playing}
                    coverTargetRef={coverWrapRef}
                  />

                  <div className="big-player-controls">
                    <button id="bigPrev" title="Previous" onClick={previousSong}>
                      ⏮
                    </button>
                    <button
                      className="big-play"
                      id="bigPlay"
                      title="Play"
                      onClick={togglePlay}
                    >
                      {playing ? 'Ⅱ' : '▶'}
                    </button>
                    <button id="bigNext" title="Next" onClick={nextSong}>
                      ⏭
                    </button>
                  </div>

                  <div className="player-page-actions">
                    <button
                      className={`detail-like ${isLiked ? 'liked' : ''}`}
                      id="detailLike"
                      onClick={() => toggleFavorite(song.id)}
                    >
                      {isLiked ? '♥ Liked' : '♡ Like'}
                    </button>
                    <button
                      className="detail-all-songs"
                      id="showAllSongs"
                      onClick={() => setPage('home')}
                    >
                      ♫ All Songs
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      <div className="player-bar">
        <div
          className="current-song"
          onClick={() => activeSongList.length && setPage('player')}
          style={{ cursor: activeSongList.length ? 'pointer' : 'default' }}
        >
          <img
            id="currentImage"
            src={song.image}
            alt="Current song"
            onError={handleImgError}
          />
          <div className="current-info">
            <h4 id="currentTitle">{song.title}</h4>
            <p id="currentArtist">{song.artist}</p>
          </div>
          <button
            className={`player-heart ${isLiked ? 'liked' : ''}`}
            id="playerHeart"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(song.id);
            }}
          >
            {isLiked ? '♥' : '♡'}
          </button>
        </div>

        <div className="player-controls">
          <div className="control-buttons">
            <button id="prevBtn" title="Previous" onClick={previousSong}>
              ⏮
            </button>
            <button
              className="main-play"
              id="playBtn"
              title="Play"
              onClick={togglePlay}
            >
              {playing ? 'Ⅱ' : '▶'}
            </button>
            <button id="nextBtn" title="Next" onClick={nextSong}>
              ⏭
            </button>
          </div>
          <div className="progress-area">
            <span id="currentTime">{currentTime}</span>
            <input
              type="range"
              className="progress"
              id="progress"
              value={progress}
              onChange={(e) => {
                setProgress(+e.target.value);
                if (audioRef.current && audioRef.current.duration) {
                  audioRef.current.currentTime =
                    (+e.target.value / 100) * audioRef.current.duration;
                }
              }}
              min="0"
              max="100"
            />
            <span id="duration">{duration}</span>
          </div>
        </div>

        <div className="volume-area">
          <span>🔊</span>
          <input
            type="range"
            className="volume"
            id="volume"
            min="0"
            max="1"
            step="0.01"
            defaultValue="0.7"
            onChange={(e) => {
              if (audioRef.current) audioRef.current.volume = +e.target.value;
            }}
          />
        </div>
      </div>

      <audio
        ref={audioRef}
        id="audio"
        crossOrigin="anonymous"
        preload="metadata"
      />
    </div>
  );
}
