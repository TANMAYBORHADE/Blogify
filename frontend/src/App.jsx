import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";

const USER = "blogify_user";
const TOKEN = "blogify_token";

function storedUser() {
  try {
    const user = JSON.parse(localStorage.getItem(USER));
    return user?.id && localStorage.getItem(TOKEN) ? user : null;
  } catch {
    return null;
  }
}

function AppRoutes() {
  const [user, setUser] = useState(storedUser);
  const navigate = useNavigate();
  const location = useLocation();

  function clearSession() {
    localStorage.removeItem(USER);
    localStorage.removeItem(TOKEN);
    setUser(null);
  }

  useEffect(() => {
    function expired() {
      clearSession();
      navigate("/login", { replace: true, state: { from: location.pathname } });
    }
    function syncSession(event) {
      if (event.key === TOKEN || event.key === null) window.location.reload();
    }
    window.addEventListener("storage", syncSession);
    window.addEventListener("blogify:unauthorized", expired);
    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("blogify:unauthorized", expired);
    };
  }, [navigate, location.pathname]);

  function signIn({ user, token }) {
    localStorage.setItem(USER, JSON.stringify(user));
    localStorage.setItem(TOKEN, token);
    setUser(user);
  }

  const from = location.state?.from;
  const destination = typeof from === "string" && /^\/(?!\/)/.test(from) ? from : "/dashboard";
  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Landing onLogin={() => navigate("/login")} />} />
      <Route path="/login" element={user ? <Navigate to={destination} replace /> :
        <Login onSuccess={signIn} onBack={() => navigate("/")} />} />
      <Route path="/*" element={<Dashboard user={user} onLogout={() => {
        // Replace the protected document so its route guard cannot race logout.
        localStorage.removeItem(USER);
        localStorage.removeItem(TOKEN);
        window.location.replace("/");
      }} />} />
    </Routes>
  );
}

export default function App() {
  return <BrowserRouter><AppRoutes /></BrowserRouter>;
}
