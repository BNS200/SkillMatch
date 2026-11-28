import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { Avatar, Banner } from "../components.jsx";

// В API из документа нет регистрации и входа, поэтому для демо выбираем тестового пользователя.
// Токены совпадают с демо-данными бэкенда (backend/app/seed.py). Только для учебного проекта!
const DEMO_USERS = [
  { name: "Иван", token: "token-ivan", note: "автор запроса про SQL" },
  { name: "Анна", token: "token-anna", note: "может откликаться на запросы" },
  { name: "Пётр", token: "token-petr", note: "ещё один участник" },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const from = (location.state && location.state.from) || "/";

  async function enter(token) {
    setError(null);
    try {
      await login(token);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div>
      <h1>Вход</h1>
      {user && <Banner tone="success">Сейчас вы вошли как {user.name}. Можно переключиться на другого.</Banner>}
      <p className="muted">
        Демо-режим: выберите тестового пользователя. Настоящая авторизация в этой итерации не реализована.
      </p>
      <div className="list">
        {DEMO_USERS.map((u) => (
          <button key={u.token} className="req-card demo-user" onClick={() => enter(u.token)}>
            <Avatar name={u.name} size={48} />
            <div className="req-main">
              <strong>{u.name}</strong>
              <div className="muted small">{u.note}</div>
            </div>
          </button>
        ))}
      </div>
      {error && <Banner tone="error">{error.message}</Banner>}
    </div>
  );
}
