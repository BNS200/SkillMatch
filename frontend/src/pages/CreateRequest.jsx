import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { BackLink, Banner, ErrorBox, Loading } from "../components.jsx";
import { useLoad } from "../hooks.js";

// Контракт №1: POST /api/v1/requests {description, skillIds}.
export default function CreateRequest() {
  const navigate = useNavigate();
  const skills = useLoad(() => api.skills(), []);
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const toggle = (id) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await api.createRequest(description, selected);
      navigate(`/requests/${created.id}`);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  if (skills.loading) return <Loading />;
  if (skills.error) return <ErrorBox error={skills.error} onRetry={skills.reload} />;

  return (
    <form onSubmit={submit}>
      <BackLink />
      <h1>Новый запрос на обмен</h1>
      <label htmlFor="description">Описание</label>
      <textarea
        id="description"
        rows={5}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Помогу с Python в обмен на помощь с Figma. Расскажите подробнее, что умеете и чему хотите научиться."
      />
      <p className="muted small">Первое предложение станет заголовком запроса.</p>
      <label>Навыки (от 1 до 5)</label>
      <div className="chips">
        {skills.data.map((s) => (
          <button
            type="button"
            key={s.id}
            className={`chip ${selected.includes(s.id) ? "chip-on" : ""}`}
            onClick={() => toggle(s.id)}
          >
            {s.name}
          </button>
        ))}
      </div>
      {error && <Banner tone="error">{error.message}</Banner>}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? "Создаём…" : "Опубликовать запрос"}
      </button>
    </form>
  );
}
