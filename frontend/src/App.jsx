import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { Loading, StateView } from "./components.jsx";
import Layout from "./Layout.jsx";
import CreateRequest from "./pages/CreateRequest.jsx";
import ExchangePage from "./pages/ExchangePage.jsx";
import Feed from "./pages/Feed.jsx";
import Login from "./pages/Login.jsx";
import MyExchanges from "./pages/MyExchanges.jsx";
import MyRequests from "./pages/MyRequests.jsx";
import Profile from "./pages/Profile.jsx";
import RequestExchanges from "./pages/RequestExchanges.jsx";
import RequestPage from "./pages/RequestPage.jsx";

function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}

function NotFound() {
  return (
    <StateView tone="purple" icon="?" title="Страница не найдена">
      <Link className="btn btn-primary" to="/">На главную</Link>
    </StateView>
  );
}

export default function App() {
  const { ready } = useAuth();
  if (!ready) return <Loading />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Feed />} />
        <Route path="requests/new" element={<RequireAuth><CreateRequest /></RequireAuth>} />
        <Route path="requests/:id" element={<RequestPage />} />
        <Route path="requests/:id/exchanges" element={<RequireAuth><RequestExchanges /></RequireAuth>} />
        <Route path="my" element={<RequireAuth><MyRequests /></RequireAuth>} />
        <Route path="exchanges" element={<RequireAuth><MyExchanges /></RequireAuth>} />
        <Route path="exchanges/:id" element={<RequireAuth><ExchangePage /></RequireAuth>} />
        <Route path="profile" element={<RequireAuth><Profile /></RequireAuth>} />
        <Route path="login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
