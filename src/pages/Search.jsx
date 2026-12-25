
import { useState } from "react";
import MusicList from "../components/MusicList.jsx";

function Search({
  songs = [],
  onPlay,
  favorites = [],
  onFavorite,
  onAddToPlaylist,
}) {
  const [query, setQuery] = useState("");

  const results = songs.filter((song) =>
    `${song.title || ""} ${song.artist || ""}`
      .toLowerCase()
      .includes(query.trim().toLowerCase())
  );

  return (
    <div className="page-content">
      <h1>Search Music</h1>

      <input
        className="search-input"
        type="search"
        placeholder="Search songs or artists..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {query.trim() !== "" && (
        <p>
          {results.length} result(s) found
        </p>
      )}

      {results.length > 0 ? (
        <MusicList
          songs={results}
          onPlay={onPlay}
          favorites={favorites}
          onFavorite={onFavorite}
          onAddToPlaylist={onAddToPlaylist}
        />
      ) : (
        <p>No songs found. Try another song or artist.</p>
      )}
    </div>
  );
}

export default Search;
