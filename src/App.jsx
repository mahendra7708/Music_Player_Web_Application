
import { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useNavigate,
} from "react-router-dom";

import songsData from "./data/songs.js";

import Signup from "./pages/Signup.jsx";
import Login from "./pages/Login.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import Home from "./pages/Home.jsx";
import Search from "./pages/Search.jsx";
import Library from "./pages/Library.jsx";
import Playlist from "./pages/Playlist.jsx";
import Favorites from "./pages/Favorites.jsx";
import Profile from "./pages/Profile.jsx";

import Navbar from "./components/Navbar.jsx";
import MusicPlayer from "./components/MusicPlayer.jsx";
import AddToPlaylistModal from "./components/AddToPlaylistModal.jsx";

import "./App.css";

const API_URL = "http://localhost:5000";

// Protect pages that require login
function ProtectedRoute({ loggedIn }) {
  return loggedIn ? <Outlet /> : <Navigate to="/login" replace />;
}

function AppLayout({ loggedIn, onLogout }) {
  const navigate = useNavigate();

  const [currentSong, setCurrentSong] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [selectedSong, setSelectedSong] = useState(null);
  const [playlistMessage, setPlaylistMessage] = useState("");
  const [playlists, setPlaylists] = useState([]);

  const songs = Array.isArray(songsData) ? songsData : [];

  const currentIndex = songs.findIndex(
    (song) => song.id === currentSong?.id
  );

  // Load favorites from MySQL
  useEffect(() => {
    if (!loggedIn) {
      setFavorites([]);
      return;
    }

    async function loadFavorites() {
      try {
        const response = await fetch(`${API_URL}/api/favorites`, {
          method: "GET",
          credentials: "include",
        });

        const data = await response.json();

        if (response.ok) {
          const favoriteIds = (data.favorites || []).map(
            (song) => Number(song.id)
          );

          setFavorites(favoriteIds);
        } else {
          console.error("Favorites loading error:", data.message);
        }
      } catch (error) {
        console.error("Error loading favorites:", error);
      }
    }

    loadFavorites();
  }, [loggedIn]);

  // Load playlists and their songs from MySQL
  useEffect(() => {
    if (!loggedIn) {
      setPlaylists([]);
      return;
    }

    async function loadPlaylists() {
      try {
        const response = await fetch(`${API_URL}/api/playlists`, {
          method: "GET",
          credentials: "include",
        });

        const data = await response.json();

        if (!response.ok) {
          console.error("Playlist loading error:", data.message);
          return;
        }

        const savedPlaylists = await Promise.all(
          (data.playlists || []).map(async (playlist) => {
            const songsResponse = await fetch(
              `${API_URL}/api/playlists/${playlist.id}/songs`,
              {
                method: "GET",
                credentials: "include",
              }
            );

            const songsData = await songsResponse.json();

            if (!songsResponse.ok) {
              console.error(
                "Playlist songs loading error:",
                songsData.message
              );

              return {
                id: Number(playlist.id),
                name: playlist.name,
                songIds: [],
              };
            }

            return {
              id: Number(playlist.id),
              name: playlist.name,
              songIds: (songsData.songs || []).map(
                (song) => Number(song.id)
              ),
            };
          })
        );

        setPlaylists(savedPlaylists);
      } catch (error) {
        console.error("Error loading playlists:", error);
      }
    }

    loadPlaylists();
  }, [loggedIn]);

  // Play a song
  function handlePlay(song) {
    if (!loggedIn) {
      navigate("/login");
      return;
    }

    setCurrentSong(song);
  }

  function playNext() {
    if (!loggedIn || !songs.length) return;

    const nextIndex =
      currentIndex < 0 ? 0 : (currentIndex + 1) % songs.length;

    setCurrentSong(songs[nextIndex]);
  }

  function playPrevious() {
    if (!loggedIn || !songs.length) return;

    const previousIndex =
      currentIndex < 0
        ? 0
        : (currentIndex - 1 + songs.length) % songs.length;

    setCurrentSong(songs[previousIndex]);
  }

  // Add or remove favorite using Flask API
  async function toggleFavorite(songId) {
    if (!loggedIn) {
      navigate("/login");
      return;
    }

    const numericSongId = Number(songId);
    const wasFavorite = favorites.includes(numericSongId);

    try {
      const response = await fetch(
        wasFavorite
          ? `${API_URL}/api/favorites/${numericSongId}`
          : `${API_URL}/api/favorites`,
        {
          method: wasFavorite ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          ...(wasFavorite
            ? {}
            : {
                body: JSON.stringify({
                  song_id: numericSongId,
                }),
              }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setFavorites((previous) =>
          wasFavorite
            ? previous.filter((id) => id !== numericSongId)
            : [...previous, numericSongId]
        );

        setPlaylistMessage(
          wasFavorite
            ? "Song removed from Favorites."
            : "Song added to Favorites."
        );
      } else {
        alert(data.message || "Unable to update Favorites.");
      }
    } catch (error) {
      console.error("Favorite API error:", error);
      alert("Unable to connect to the server.");
    }
  }

  // Remove favorite from Favorites page
  async function removeFavorite(songId) {
    if (!loggedIn) {
      navigate("/login");
      return;
    }

    const numericSongId = Number(songId);

    if (!favorites.includes(numericSongId)) return;

    try {
      const response = await fetch(
        `${API_URL}/api/favorites/${numericSongId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (response.ok) {
        setFavorites((previous) =>
          previous.filter((id) => id !== numericSongId)
        );

        setPlaylistMessage("Song removed from Favorites.");
      } else {
        alert(data.message || "Unable to remove favorite.");
      }
    } catch (error) {
      console.error("Remove favorite error:", error);
      alert("Unable to connect to the server.");
    }
  }

  // Open Add to Playlist popup
  function openPlaylistPopup(song) {
    if (!loggedIn) {
      navigate("/login");
      return;
    }

    if (!song || song.id === undefined) return;

    setPlaylistMessage("");
    setSelectedSong(song);
  }

  // Add song to an existing MySQL playlist
  async function addSongToPlaylist(playlistId, song) {
    if (!loggedIn || !song) return;

    const numericPlaylistId = Number(playlistId);
    const numericSongId = Number(song.id);

    const target = playlists.find(
      (playlist) => Number(playlist.id) === numericPlaylistId
    );

    if (!target) {
      setPlaylistMessage("Please select a valid playlist.");
      return;
    }

    if (target.songIds.includes(numericSongId)) {
      setPlaylistMessage(
        `"${song.title}" is already in "${target.name}".`
      );
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/playlists/${numericPlaylistId}/songs`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            song_id: numericSongId,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setPlaylistMessage(
          data.message || "Unable to add song to playlist."
        );
        return;
      }

      setPlaylists((previous) =>
        previous.map((playlist) =>
          Number(playlist.id) === numericPlaylistId
            ? {
                ...playlist,
                songIds: [...playlist.songIds, numericSongId],
              }
            : playlist
        )
      );

      setPlaylistMessage(
        `Added "${song.title}" to "${target.name}".`
      );

      setSelectedSong(null);
    } catch (error) {
      console.error("Add song to playlist error:", error);
      setPlaylistMessage("Unable to connect to the server.");
    }
  }

  // Create a new MySQL playlist and add the selected song
  async function createPlaylist(name, song) {
    if (!loggedIn || !song) return;

    const cleanName = name.trim();

    if (!cleanName) {
      setPlaylistMessage("Please enter a playlist name.");
      return;
    }

    const existing = playlists.find(
      (playlist) =>
        playlist.name.toLowerCase() === cleanName.toLowerCase()
    );

    if (existing) {
      await addSongToPlaylist(existing.id, song);
      return;
    }

    try {
      // First create the playlist
      const createResponse = await fetch(`${API_URL}/api/playlists`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name: cleanName,
        }),
      });

      const createData = await createResponse.json();

      if (!createResponse.ok) {
        setPlaylistMessage(
          createData.message || "Unable to create playlist."
        );
        return;
      }

      const newPlaylistId = Number(createData.playlist_id);

      // Then add the selected song to the new playlist
      const addResponse = await fetch(
        `${API_URL}/api/playlists/${newPlaylistId}/songs`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            song_id: Number(song.id),
          }),
        }
      );

      const addData = await addResponse.json();

      if (!addResponse.ok) {
        setPlaylistMessage(
          `Playlist created, but the song could not be added: ${
            addData.message || "Please try again."
          }`
        );

        setSelectedSong(null);

        // Reload playlists so the newly created playlist appears
        const refreshResponse = await fetch(
          `${API_URL}/api/playlists`,
          { credentials: "include" }
        );
        const refreshData = await refreshResponse.json();

        if (refreshResponse.ok) {
          setPlaylists(
            (refreshData.playlists || []).map((playlist) => ({
              id: Number(playlist.id),
              name: playlist.name,
              songIds: [],
            }))
          );
        }

        return;
      }

      setPlaylists((previous) => [
        ...previous,
        {
          id: newPlaylistId,
          name: cleanName,
          songIds: [Number(song.id)],
        },
      ]);

      setPlaylistMessage(
        `Created "${cleanName}" and added "${song.title}".`
      );

      setSelectedSong(null);
    } catch (error) {
      console.error("Create playlist error:", error);
      setPlaylistMessage("Unable to connect to the server.");
    }
  }

  // Remove song from a MySQL playlist
  async function removeSongFromPlaylist(playlistId, songId) {
    if (!loggedIn) return;

    const numericPlaylistId = Number(playlistId);
    const numericSongId = Number(songId);

    try {
      const response = await fetch(
        `${API_URL}/api/playlists/${numericPlaylistId}/songs/${numericSongId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setPlaylistMessage(
          data.message || "Unable to remove song from playlist."
        );
        return;
      }

      setPlaylists((previous) =>
        previous.map((playlist) =>
          Number(playlist.id) === numericPlaylistId
            ? {
                ...playlist,
                songIds: playlist.songIds.filter(
                  (id) => Number(id) !== numericSongId
                ),
              }
            : playlist
        )
      );

      setPlaylistMessage("Song removed from playlist.");
    } catch (error) {
      console.error("Remove playlist song error:", error);
      setPlaylistMessage("Unable to connect to the server.");
    }
  }

  // Delete an entire playlist from MySQL
  async function deletePlaylist(playlistId) {
    if (!loggedIn) return;

    const numericPlaylistId = Number(playlistId);

    const target = playlists.find(
      (playlist) => Number(playlist.id) === numericPlaylistId
    );

    if (!target) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${target.name}" playlist?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/api/playlists/${numericPlaylistId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setPlaylistMessage(
          data.message || "Unable to delete playlist."
        );
        return;
      }

      setPlaylists((previous) =>
        previous.filter(
          (playlist) => Number(playlist.id) !== numericPlaylistId
        )
      );

      setPlaylistMessage(
        `"${target.name}" playlist deleted successfully.`
      );
    } catch (error) {
      console.error("Delete playlist error:", error);
      setPlaylistMessage("Unable to connect to the server.");
    }
  }

  const pageProps = {
    songs,
    currentSong,
    onPlay: handlePlay,
    favorites,
    onFavorite: toggleFavorite,
    onRemoveFavorite: removeFavorite,
    playlists,
    onAddToPlaylist: openPlaylistPopup,
    onRemoveFromPlaylist: removeSongFromPlaylist,
    onDeletePlaylist: deletePlaylist,
  };

  return (
    <div className="app-layout">
      <Navbar loggedIn={loggedIn} onLogout={onLogout} />

      <Routes>
        <Route
          path="/home"
          element={<Home {...pageProps} loggedIn={loggedIn} />}
        />

        <Route element={<ProtectedRoute loggedIn={loggedIn} />}>
          <Route path="/search" element={<Search {...pageProps} />} />
          <Route path="/library" element={<Library {...pageProps} />} />
          <Route path="/playlist" element={<Playlist {...pageProps} />} />
          <Route path="/favorites" element={<Favorites {...pageProps} />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route
          path="*"
          element={<Navigate to="/home" replace />}
        />
      </Routes>

      {loggedIn && (
        <MusicPlayer
          currentSong={currentSong}
          onNext={playNext}
          onPrevious={playPrevious}
        />
      )}

      {loggedIn && selectedSong && (
        <AddToPlaylistModal
          song={selectedSong}
          playlists={playlists}
          onAdd={addSongToPlaylist}
          onCreate={createPlaylist}
          onClose={() => setSelectedSong(null)}
        />
      )}

      {playlistMessage && loggedIn && (
        <div className="playlist-toast" role="status">
          <span>{playlistMessage}</span>
          <button
            type="button"
            onClick={() => setPlaylistMessage("")}
            aria-label="Close message"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Check existing Flask login session
  useEffect(() => {
    async function checkLogin() {
      try {
        const response = await fetch(
          `${API_URL}/api/check-login`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        const data = await response.json();

        setLoggedIn(response.ok && data.logged_in === true);
      } catch (error) {
        console.error("Session check error:", error);
        setLoggedIn(false);
      } finally {
        setCheckingSession(false);
      }
    }

    checkLogin();
  }, []);

  function handleLogin() {
    setLoggedIn(true);
  }

  // Logout from Flask session
  async function handleLogout() {
    try {
      await fetch(`${API_URL}/api/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoggedIn(false);
    }
  }

  if (checkingSession) {
    return <div>Checking login session...</div>;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/home" replace />}
        />

        <Route
          path="/login"
          element={
            loggedIn ? (
              <Navigate to="/home" replace />
            ) : (
              <Login onLogin={handleLogin} />
            )
          }
        />

        <Route
          path="/signup"
          element={
            loggedIn ? (
              <Navigate to="/home" replace />
            ) : (
              <Signup />
            )
          }
        />
        <Route
  path="/forgot-password"
  element={<ForgotPassword />}
/>

        <Route
          path="/*"
          element={
            <AppLayout
              loggedIn={loggedIn}
              onLogout={handleLogout}
            />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
