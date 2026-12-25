
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5000";

function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await fetch(
          `${API_URL}/api/check-login`,
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (response.ok && data.logged_in) {
          setUser(data.user);
          setName(data.user.name);
          setEmail(data.user.email);
        } else {
          setError("Please login again.");
        }
      } catch (err) {
        setError("Unable to connect to server.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleUpdate(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/update-profile`,
        {
          method: "PUT",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name, email }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setUser(data.user);
        setName(data.user.name);
        setEmail(data.user.email);
        setEditing(false);
        setMessage("Profile updated successfully!");
      } else {
        setError(data.message || "Unable to update profile.");
      }
    } catch (err) {
      setError("Unable to connect to server.");
    }
  }

  if (loading) {
    return <div className="profile-page">Loading profile...</div>;
  }

  if (error && !user) {
    return (
      <div className="profile-page">
        <p>{error}</p>
        <Link to="/login">Go to Login</Link>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="profile-card">
        <div className="profile-avatar-large">
          {(user?.name || "U").charAt(0).toUpperCase()}
        </div>

        <h1>My Profile</h1>
        <p className="profile-subtitle">Your TuneWave account</p>

        {message && <p>{message}</p>}
        {error && <p>{error}</p>}

        {!editing ? (
          <>
            <div className="profile-detail">
              <span>User ID</span>
              <strong>{user.id}</strong>
            </div>

            <div className="profile-detail">
              <span>Full Name</span>
              <strong>{user.name}</strong>
            </div>

            <div className="profile-detail">
              <span>Email Address</span>
              <strong>{user.email}</strong>
            </div>

           <button
  type="button"
  className="profile-home-button"
  style={{ cursor: "pointer", pointerEvents: "auto" }}
  onClick={() => {
    console.log("Edit Profile clicked");
    setEditing(true);
    setMessage("");
    setError("");
  }}
>
  Edit Profile
</button>
          </>
        ) : (
          <form onSubmit={handleUpdate}>
            <div className="profile-detail">
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="profile-detail">
              <label>Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="profile-home-button"
            >
              Save Changes
            </button>

            <button
              type="button"
              onClick={() => {
                setEditing(false);
                setName(user.name);
                setEmail(user.email);
                setError("");
              }}
            >
              Cancel
            </button>
          </form>
        )}

        <Link to="/home" className="profile-home-button">
          Back to Home
        </Link>
      </div>
    </div>
  );
}

export default Profile;
