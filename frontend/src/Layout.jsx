import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import { Avatar } from "./components.jsx";
import { Icon } from "./icons.jsx";

const NAV = [
  { to: "/", label: "Главная", icon: Icon.Home, end: true },
  { to: "/my", label: "Мои запросы", icon: Icon.Send },
  { to: "/exchanges", label: "Мои обмены", icon: Icon.Repeat },
  { label: "Уведомления", icon: Icon.Bell, disabled: true },
  { to: "/profile", label: "Профиль", icon: Icon.User },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const onLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="logo">
          <Icon.Logo width={28} height={28} />
          <span>SkillMatch</span>
        </Link>
        <nav className="side-nav">
          {NAV.map((item) => {
            const Ico = item.icon;
            if (item.disabled) {
              return (
                <span key={item.label} className="nav-item disabled" title="Появится в следующей итерации">
                  <Ico /> {item.label}
                </span>
              );
            }
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className="nav-item">
                <Ico /> {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="main">
        <header className="topbar">
          {location.pathname === "/" ? (
            <label className="search">
              <Icon.Search width={18} height={18} />
              <input
                type="search"
                placeholder="Поиск по навыкам…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          ) : (
            <span />
          )}
          {user ? (
            <div className="user-menu">
              <button className="user-button" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}>
                <Avatar name={user.name} size={38} />
                <Icon.ChevronDown width={16} height={16} />
              </button>
              {menuOpen && (
                <div className="menu" onClick={() => setMenuOpen(false)}>
                  <div className="menu-name">{user.name}</div>
                  <Link to="/profile">Профиль</Link>
                  <Link to="/login">Сменить пользователя</Link>
                  <button onClick={onLogout}>Выйти</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary">Войти</Link>
          )}
        </header>
        <main className="content">
          <Outlet context={{ search, setSearch }} />
        </main>
      </div>
    </div>
  );
}
