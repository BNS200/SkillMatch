import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Avatar, Banner, ErrorBox, Loading } from "../components.jsx";
import { useLoad } from "../hooks.js";

// PUT /api/v1/users/me/skills: навыки «умею» и «изучаю».
export default function Profile() {
  const { user, reloadUser } = useAuth();
  const skills = useLoad(() => api.skills(), []);
  const [types, setTypes] = useState({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const map = {};
    user.skills.knows.forEach((s) => (map[s.id] = "KNOWS"));
    user.skills.learns.forEach((s) => (map[s.id] = "LEARNS"));
    setTypes(map);
  }, [user]);

  async function save() {
    const knows = [];
    const learns = [];
    Object.entries(types).forEach(([id, type]) => {
      if (type === "KNOWS") knows.push(Number(id));
      if (type === "LEARNS") learns.push(Number(id));
    });
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await api.saveSkills(knows, learns);
      await reloadUser();
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (skills.loading) return <Loading />;
  if (skills.error) return <ErrorBox error={skills.error} onRetry={skills.reload} />;

  return (
    <div>
      <h1>Профиль</h1>
      <div className="person">
        <Avatar name={user.name} size={64} />
        <div className="person-info">
          <div className="person-name">{user.name}</div>
          <div className="muted">{user.email}</div>
          <div className="muted small">
            Telegram: {user.telegram || "не указан"} · Завершённых обменов: {user.completedCount}
          </div>
        </div>
      </div>

      <h2 className="section">Мои навыки</h2>
      {skills.data.map((s) => (
        <div className="skill-row" key={s.id}>
          <span>{s.name}</span>
          <select
            value={types[s.id] || ""}
            onChange={(e) => {
              setSaved(false);
              setTypes((cur) => ({ ...cur, [s.id]: e.target.value }));
            }}
          >
            <option value="">не указано</option>
            <option value="KNOWS">умею</option>
            <option value="LEARNS">изучаю</option>
          </select>
        </div>
      ))}
      {error && <Banner tone="error">{error.message}</Banner>}
      {saved && <Banner tone="success">Навыки сохранены</Banner>}
      <button className="btn btn-primary" onClick={save} disabled={busy}>
        {busy ? "Сохраняем…" : "Сохранить"}
      </button>
    </div>
  );
}
