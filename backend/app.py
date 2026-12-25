
from flask import Flask, request, jsonify, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from db import get_db_connection
import mysql.connector
import os

app = Flask(__name__)

app.secret_key = os.getenv("FLASK_SECRET_KEY")

CORS(
    app,
    origins=["http://localhost:5173"],
    supports_credentials=True
)

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# Home API
@app.route("/")
def home():
    return jsonify({
        "message": "TuneWave Backend is running"
    })


# Signup API
@app.route("/api/signup", methods=["POST"])
def signup():

    data = request.get_json(silent=True) or {}

    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or not password:
        return jsonify({
            "message": "All fields are required"
        }), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must contain at least 6 characters"
        }), 400

    hashed_password = generate_password_hash(password)

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = """
        INSERT INTO users (name, email, password)
        VALUES (%s, %s, %s)
        """

        cursor.execute(
            query,
            (name, email, hashed_password)
        )

        connection.commit()

        return jsonify({
            "message": "Registration successful"
        }), 201

    except mysql.connector.IntegrityError:
        return jsonify({
            "message": "Email already exists"
        }), 409

    finally:
        cursor.close()
        connection.close()


# Login API
@app.route("/api/login", methods=["POST"])
def login():

    data = request.get_json(silent=True) or {}

    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
        SELECT * FROM users
        WHERE email = %s
        """

        cursor.execute(query, (email,))
        user = cursor.fetchone()

        if user and check_password_hash(user["password"], password):

            session.clear()
            session["user_id"] = user["id"]

            return jsonify({
                "message": "Login successful",
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"]
                }
            }), 200

        return jsonify({
            "message": "Invalid email or password"
        }), 401

    finally:
        cursor.close()
        connection.close()


# Logout API
@app.route("/api/logout", methods=["POST"])
def logout():

    session.clear()

    return jsonify({
        "message": "Logout successful"
    }), 200


# Check Login API
@app.route("/api/check-login", methods=["GET"])
def check_login():

    if "user_id" not in session:
        return jsonify({
            "logged_in": False,
            "message": "User is not logged in"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
        SELECT id, name, email
        FROM users
        WHERE id = %s
        """

        cursor.execute(query, (session["user_id"],))
        user = cursor.fetchone()

        if user:
            return jsonify({
                "logged_in": True,
                "user": user
            }), 200

        session.clear()

        return jsonify({
            "logged_in": False,
            "message": "User not found"
        }), 401

    finally:
        cursor.close()
        connection.close()

# Update Profile API
@app.route("/api/update-profile", methods=["PUT"])
def update_profile():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}

    name = str(data.get("name") or "").strip()
    email = str(data.get("email") or "").strip().lower()

    if not name or not email:
        return jsonify({
            "message": "Name and email are required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
        UPDATE users
        SET name = %s, email = %s
        WHERE id = %s
        """

        cursor.execute(
            query,
            (name, email, session["user_id"])
        )

        connection.commit()

        cursor.execute(
            "SELECT id, name, email FROM users WHERE id = %s",
            (session["user_id"],)
        )

        user = cursor.fetchone()

        return jsonify({
            "message": "Profile updated successfully",
            "user": user
        }), 200

    except mysql.connector.IntegrityError:
        return jsonify({
            "message": "This email is already registered"
        }), 409

    finally:
        cursor.close()
        connection.close()
    # Change Password API
@app.route("/api/change-password", methods=["PUT"])
def change_password():

    if "user_id" not in session:
        return jsonify({"message": "Please login first"}), 401

    data = request.get_json(silent=True) or {}

    current_password = data.get("current_password", "")
    new_password = data.get("new_password", "")

    if not current_password or not new_password:
        return jsonify({"message": "Both passwords are required"}), 400

    if len(new_password) < 6:
        return jsonify({
            "message": "New password must contain at least 6 characters"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT password FROM users WHERE id = %s",
            (session["user_id"],)
        )

        user = cursor.fetchone()

        if not user or not check_password_hash(
            user["password"], current_password
        ):
            return jsonify({
                "message": "Current password is incorrect"
            }), 400

        hashed_password = generate_password_hash(new_password)

        cursor.execute(
            "UPDATE users SET password = %s WHERE id = %s",
            (hashed_password, session["user_id"])
        )

        connection.commit()

        return jsonify({
            "message": "Password changed successfully"
        }), 200

    finally:
        cursor.close()
        connection.close()


# Get All Songs API
@app.route("/api/songs", methods=["GET"])
def get_songs():

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = "SELECT * FROM songs"

        cursor.execute(query)
        songs = cursor.fetchall()

        return jsonify({
            "songs": songs
        }), 200

    finally:
        cursor.close()
        connection.close()


# Add Song to Favorites API
@app.route("/api/favorites", methods=["POST"])
def add_favorite():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}
    song_id = data.get("song_id")

    if not song_id:
        return jsonify({
            "message": "Song ID is required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = """
        INSERT INTO favorites (user_id, song_id)
        VALUES (%s, %s)
        """

        cursor.execute(
            query,
            (session["user_id"], song_id)
        )

        connection.commit()

        return jsonify({
            "message": "Song added to favorites"
        }), 201

    except mysql.connector.IntegrityError:
        return jsonify({
            "message": "Song already in favorites or song does not exist"
        }), 409

    finally:
        cursor.close()
        connection.close()


# Get Favorite Songs API
@app.route("/api/favorites", methods=["GET"])
def get_favorites():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
        SELECT songs.*
        FROM favorites
        JOIN songs ON favorites.song_id = songs.id
        WHERE favorites.user_id = %s
        """

        cursor.execute(query, (session["user_id"],))
        favorites = cursor.fetchall()

        return jsonify({
            "favorites": favorites
        }), 200

    finally:
        cursor.close()
        connection.close()


# Remove Song from Favorites API
@app.route("/api/favorites/<int:song_id>", methods=["DELETE"])
def remove_favorite(song_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = """
        DELETE FROM favorites
        WHERE user_id = %s AND song_id = %s
        """

        cursor.execute(
            query,
            (session["user_id"], song_id)
        )

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Favorite song not found"
            }), 404

        return jsonify({
            "message": "Song removed from favorites"
        }), 200

    finally:
        cursor.close()
        connection.close()


# Create Playlist API
@app.route("/api/playlists", methods=["POST"])
def create_playlist():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()

    if not name:
        return jsonify({
            "message": "Playlist name is required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = """
        INSERT INTO playlists (user_id, name)
        VALUES (%s, %s)
        """

        cursor.execute(
            query,
            (session["user_id"], name)
        )

        connection.commit()
        playlist_id = cursor.lastrowid

        return jsonify({
            "message": "Playlist created successfully",
            "playlist_id": playlist_id
        }), 201

    finally:
        cursor.close()
        connection.close()


# Get All Playlists API
@app.route("/api/playlists", methods=["GET"])
def get_playlists():

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
        SELECT * FROM playlists
        WHERE user_id = %s
        """

        cursor.execute(query, (session["user_id"],))
        playlists = cursor.fetchall()

        return jsonify({
            "playlists": playlists
        }), 200

    finally:
        cursor.close()
        connection.close()


# Add Song to Playlist API
@app.route("/api/playlists/<int:playlist_id>/songs", methods=["POST"])
def add_song_to_playlist(playlist_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    data = request.get_json(silent=True) or {}
    song_id = data.get("song_id")

    if not song_id:
        return jsonify({
            "message": "Song ID is required"
        }), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT id FROM playlists
            WHERE id = %s AND user_id = %s
            """,
            (playlist_id, session["user_id"])
        )

        if not cursor.fetchone():
            return jsonify({
                "message": "Playlist not found"
            }), 404

        query = """
        INSERT INTO playlist_songs (playlist_id, song_id)
        VALUES (%s, %s)
        """

        cursor.execute(query, (playlist_id, song_id))
        connection.commit()

        return jsonify({
            "message": "Song added to playlist"
        }), 201

    except mysql.connector.IntegrityError:
        return jsonify({
            "message": "Song already exists or song does not exist"
        }), 409

    finally:
        cursor.close()
        connection.close()


# Get Songs from Playlist API
@app.route("/api/playlists/<int:playlist_id>/songs", methods=["GET"])
def get_playlist_songs(playlist_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            """
            SELECT id FROM playlists
            WHERE id = %s AND user_id = %s
            """,
            (playlist_id, session["user_id"])
        )

        if not cursor.fetchone():
            return jsonify({
                "message": "Playlist not found"
            }), 404

        query = """
        SELECT songs.*
        FROM playlist_songs
        JOIN songs ON playlist_songs.song_id = songs.id
        WHERE playlist_songs.playlist_id = %s
        """

        cursor.execute(query, (playlist_id,))
        songs = cursor.fetchall()

        return jsonify({
            "songs": songs
        }), 200

    finally:
        cursor.close()
        connection.close()


# Remove Song from Playlist API
@app.route("/api/playlists/<int:playlist_id>/songs/<int:song_id>", methods=["DELETE"])
def remove_song_from_playlist(playlist_id, song_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            """
            SELECT id FROM playlists
            WHERE id = %s AND user_id = %s
            """,
            (playlist_id, session["user_id"])
        )

        if not cursor.fetchone():
            return jsonify({
                "message": "Playlist not found"
            }), 404

        query = """
        DELETE FROM playlist_songs
        WHERE playlist_id = %s AND song_id = %s
        """

        cursor.execute(query, (playlist_id, song_id))
        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Song not found in playlist"
            }), 404

        return jsonify({
            "message": "Song removed from playlist"
        }), 200

    finally:
        cursor.close()
        connection.close()


# Delete Playlist API
@app.route("/api/playlists/<int:playlist_id>", methods=["DELETE"])
def delete_playlist(playlist_id):

    if "user_id" not in session:
        return jsonify({
            "message": "Please login first"
        }), 401

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        query = """
        DELETE FROM playlists
        WHERE id = %s AND user_id = %s
        """

        cursor.execute(
            query,
            (playlist_id, session["user_id"])
        )

        connection.commit()

        if cursor.rowcount == 0:
            return jsonify({
                "message": "Playlist not found"
            }), 404

        return jsonify({
            "message": "Playlist deleted successfully"
        }), 200

    finally:
        cursor.close()
        connection.close()

# Forgot Password API
@app.route("/api/forgot-password", methods=["PUT"])
def forgot_password():

    data = request.get_json(silent=True) or {}

    email = str(data.get("email") or "").strip().lower()
    new_password = data.get("new_password", "")

    if not email or not new_password:
        return jsonify({"message": "Email and new password are required"}), 400

    if len(new_password) < 6:
        return jsonify({"message": "Password must contain at least 6 characters"}), 400

    connection = get_db_connection()
    cursor = connection.cursor()

    try:
        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        user = cursor.fetchone()

        if not user:
            return jsonify({"message": "Email address not found"}), 404

        hashed_password = generate_password_hash(new_password)

        cursor.execute(
            "UPDATE users SET password = %s WHERE email = %s",
            (hashed_password, email)
        )

        connection.commit()

        return jsonify({"message": "Password reset successfully"}), 200

    finally:
        cursor.close()
        connection.close()



if __name__ == "__main__":
    app.run(debug=True, port=5000)
