import { useEffect, useState } from "react";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

const USER_STORAGE_KEY = "blogify_user";
const TOKEN_STORAGE_KEY = "blogify_token";

export default function App() {
  const [page, setPage] = useState("landing");
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = window.localStorage.getItem(USER_STORAGE_KEY);
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY);

    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setPage("dashboard");
    }
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(USER_STORAGE_KEY);
      setUser(null);
      setPage("login");
    };
    window.addEventListener("blogify:unauthorized", onUnauthorized);
    return () => window.removeEventListener("blogify:unauthorized", onUnauthorized);
  }, []);

  const handleLogin = () => setPage("login");

  const handleAuthSuccess = ({ token, user: authenticatedUser }) => {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authenticatedUser));
    setUser(authenticatedUser);
    setPage("dashboard");
  };

  const handleLogout = () => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
    setPage("landing");
  };

  if (page === "landing") {
    return <Landing onLogin={handleLogin} />;
  }

  if (page === "login") {
    return <Login onSuccess={handleAuthSuccess} onBack={() => setPage("landing")} />;
  }

  return <Dashboard user={user} onLogout={handleLogout} />;
}
