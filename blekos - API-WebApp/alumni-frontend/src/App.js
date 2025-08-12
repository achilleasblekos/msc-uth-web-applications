import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import AlumniMap from "./AlumniMap";
import AlumniList from "./AlumniList";
import ChartPage from "./ChartPage";
import LoginForm from "./LoginForm";
import RegisterForm from "./RegisterForm";

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const token = localStorage.getItem("access");
    const user = localStorage.getItem("username");
    const adminFlag = localStorage.getItem("is_admin");

    if (token && user) {
      setIsAuthenticated(true);
      setUsername(user);
      setIsAdmin(adminFlag === "true");
    }
  }, []);

  const handleLogin = () => {
    const user = localStorage.getItem("username");
    const adminFlag = localStorage.getItem("is_admin");

    setIsAuthenticated(true);
    setUsername(user);
    setIsAdmin(adminFlag === "true");

    setMessage(`✅ Welcome, ${user}!`);
    setTimeout(() => setMessage(""), 3000);
  };

  const handleLogout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("username");
    localStorage.removeItem("is_admin");

    setIsAuthenticated(false);
    setUsername("");
    setIsAdmin(false);

    setMessage("✅ You have been logged out.");
    setTimeout(() => setMessage(""), 3000);
  };

  return (
    <Router>
      <div>
        <nav
          style={{
            background: "#89c1fd",
            color: "#fff",
            padding: "0.7rem 2rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <img
              src="/UTH_LOGO_30YEARS_COLOR_EL2b.png"
              alt="UTH logo"
              style={{ height: 40, marginRight: 10 }}
            />

            <Link to="/map" style={{ color: "#fff", marginLeft: 20 }}>
              Map
            </Link>
            <Link to="/alumni" style={{ color: "#fff", marginLeft: 10 }}>
              Alumni
            </Link>
            <Link to="/charts" style={{ color: "#fff", marginLeft: 10 }}>
              Charts
            </Link>
          </div>
          <div>
            {isAuthenticated ? (
              <>
                <span style={{ marginRight: 10 }}>
                  👤 {username} {isAdmin}
                </span>
                <button
                  onClick={handleLogout}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "#fff",
                    cursor: "pointer",
                  }}
                  title="Logout"
                  aria-label="Logout"
                  data-testid="logout-button"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" style={{ color: "#fff", marginLeft: 10 }}>
                  Login
                </Link>
                <Link to="/register" style={{ color: "#fff", marginLeft: 10 }}>
                  Register
                </Link>
              </>
            )}
          </div>
        </nav>

        {message && (
          <div
            className="alert alert-success text-center"
            style={{ margin: "0", borderRadius: "0" }}
          >
            {message}
          </div>
        )}

        <Routes>
          <Route path="/" element={<AlumniMap />} />
          <Route path="/map" element={<AlumniMap />} />
          <Route
            path="/alumni"
            element={<AlumniList onUserDelete={handleLogout} />}
          />
          <Route path="/charts" element={<ChartPage />} />
          <Route path="/login" element={<LoginForm onLogin={handleLogin} />} />
          <Route path="/register" element={<RegisterForm />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
