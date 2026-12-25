
import { useNavigate } from "react-router-dom";
import MusicList from "../components/MusicList.jsx";

function Library({
  songs = [],
  onPlay,
  favorites = [],
  onFavorite,
  onAddToPlaylist,
  playlists = [],
}) {
  const navigate = useNavigate();

  const favoriteSongs = songs.filter((song) =>
    favorites.includes(Number(song.id))
  );

  return (
    <div className="page-content">
      <section className="welcome-banner">
        <p>YOUR MUSIC COLLECTION</p>
        <h1>My Library</h1>
        <p>Explore your music and play your favorite tracks.</p>
      </section>

      {/* Favorite Songs */}
      <section>
        <h2>My Favorite Songs</h2>

        {favoriteSongs.length > 0 ? (
          <MusicList
            songs={favoriteSongs}
            onPlay={onPlay}
            favorites={favorites}
            onFavorite={onFavorite}
            onAddToPlaylist={onAddToPlaylist}
          />
        ) : (
          <p>You haven't added any favorite songs yet.</p>
        )}
      </section>

      {/* My Playlists */}
      <section>
        <h2>My Playlists</h2>

        {playlists.length > 0 ? (
          <div className="library-playlists">
            {playlists.map((playlist) => (
              <div
                className="playlist-section"
                key={playlist.id}
              >
                <h3>{playlist.name}</h3>

                <p>
                  {playlist.songIds.length} song(s)
                </p>

                <button
                  type="button"
                  onClick={() => navigate("/playlist")}
                >
                  View Playlists
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p>You haven't created any playlists yet.</p>
        )}
      </section>

      {/* All Songs */}
      <section>
        <h2>All Songs</h2>

        <MusicList
          songs={songs}
          onPlay={onPlay}
          favorites={favorites}
          onFavorite={onFavorite}
          onAddToPlaylist={onAddToPlaylist}
        />
      </section>
    </div>
  );
}

export default Library;
