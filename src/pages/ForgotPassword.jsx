
import { useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5000";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleReset(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/api/forgot-password`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            new_password: newPassword,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage(data.message);
        setEmail("");
        setNewPassword("");
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError("Unable to connect to server.");
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Forgot Password?</h1>
        <p>Enter your registered email and new password.</p>

        {message && <p style={{ color: "green" }}>{message}</p>}
        {error && <p style={{ color: "red" }}>{error}</p>}

        <form onSubmit={handleReset}>
          <input
            type="email"
            placeholder="Registered Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            minLength={6}
            required
          />

          <button type="submit">Reset Password</button>
        </form>

        <p>
          <Link to="/login">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}

export default ForgotPassword;
