import { useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { ErrorBox, Loading, RequestCard, StateView } from "../components.jsx";
import { useLoad } from "../hooks.js";
import { Icon } from "../icons.jsx";

// US-01: лента опубликованных запросов. Данные только из API; фильтры и поиск работают на клиенте.
export default function Feed() {
  const { search, setSearch } = useOutletContext();
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.requests(), []);
  const [active, setActive] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // Навыки из ленты, самые частые первыми.
  const skillNames = useMemo(() => {
    const counts = {};
    (data || []).forEach((r) => r.skills.forEach((s) => (counts[s.name] = (counts[s.name] || 0) + 1)));
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a] || a.localeCompare(b));
  }, [data]);

  if (loading) return <Loading label="Загрузка запросов…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} title="Не удалось загрузить запросы" />;

  const query = search.trim().toLowerCase();
  const filtered = data.filter(
    (r) =>
      (!active || r.skills.some((s) => s.name === active)) &&
      (!query ||
        r.skills.some((s) => s.name.toLowerCase().includes(query)) ||
        r.description.toLowerCase().includes(query) ||
        r.author.name.toLowerCase().includes(query))
  );
  const filtersOn = Boolean(active || query);
  const chips = expanded ? skillNames : skillNames.slice(0, 3);

  const resetFilters = () => {
    setActive(null);
    setSearch("");
  };

  return (
    <div>
      <div className="page-head">
        <h1>Доступные запросы</h1>
        <Link to="/requests/new" className="btn btn-primary btn-sm">Новый запрос</Link>
      </div>

      <div className="chips">
        <button className={`chip ${active === null ? "chip-on" : ""}`} onClick={() => setActive(null)}>Все</button>
        {chips.map((name) => (
          <button
            key={name}
            className={`chip ${active === name ? "chip-on" : ""}`}
            onClick={() => setActive(active === name ? null : name)}
          >
            {name}
          </button>
        ))}
        <button
          className="chip chip-icon"
          onClick={() => setExpanded((e) => !e)}
          aria-pressed={expanded}
          title="Показать все навыки"
        >
          <Icon.Sliders width={18} height={18} />
        </button>
      </div>

      {filtered.length === 0 ? (
        <StateView
          icon={<Icon.SearchBig width={44} height={44} />}
          title="Пока нет запросов"
          text="Попробуйте изменить фильтры или загляните позже"
        >
          {filtersOn && <button className="btn btn-outline" onClick={resetFilters}>Сбросить фильтры</button>}
        </StateView>
      ) : (
        <div className="list">
          {filtered.map((r) => {
            const own = user && r.authorId === user.id;
            return (
              <RequestCard
                key={r.id}
                request={r}
                action={
                  <Link to={`/requests/${r.id}`} className="btn btn-outline btn-sm">
                    {own ? "Открыть" : "Откликнуться"}
                  </Link>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
