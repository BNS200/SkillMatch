import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./icons.jsx";
import { avatarColor, initials, splitDescription, timeAgo } from "./utils.js";

const STATUS_LABELS = {
  OPEN: "Открыт",
  CLOSED: "Закрыт",
  PENDING: "Ожидает ответа",
  ACCEPTED: "Принят",
};

export function Avatar({ name, size = 44 }) {
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), background: avatarColor(name) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

// Состояние загрузки: спиннер и подпись (макет «Загрузка запросов…»).
export function Loading({ label = "Загрузка…" }) {
  return (
    <div className="state">
      <div className="spinner" role="status" aria-label={label} />
      <p className="state-title">{label}</p>
    </div>
  );
}

// Универсальное состояние-заглушка: успех, ошибка, пустой список.
export function StateView({ tone = "purple", icon, title, text, children }) {
  return (
    <div className={`state state-${tone}`}>
      <div className="state-icon">{icon}</div>
      <h2 className="state-title">{title}</h2>
      {text && <p className="state-text">{text}</p>}
      {children && <div className="state-actions">{children}</div>}
    </div>
  );
}

// Ошибка загрузки: красный значок и кнопка «Повторить».
export function ErrorBox({ error, onRetry, title = "Не удалось загрузить данные" }) {
  const needLogin = error && error.status === 401;
  return (
    <StateView
      tone="red"
      icon="!"
      title={title}
      text={(error && error.message) || "Пожалуйста, попробуйте позже"}
    >
      {needLogin ? (
        <Link className="btn btn-primary" to="/login">Войти</Link>
      ) : (
        onRetry && <button className="btn btn-primary" onClick={onRetry}>Повторить</button>
      )}
    </StateView>
  );
}

export function Banner({ tone = "info", children }) {
  return (
    <div className={`banner banner-${tone}`} role={tone === "error" ? "alert" : undefined}>
      {children}
    </div>
  );
}

export function SkillTags({ skills }) {
  if (!skills || skills.length === 0) return null;
  return (
    <div className="tags">
      {skills.map((s) => (
        <span className="tag" key={s.id}>{s.name}</span>
      ))}
    </div>
  );
}

export function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{STATUS_LABELS[status] || status}</span>;
}

// Карточка запроса из ленты (макет US-01).
export function RequestCard({ request, action }) {
  const { title } = splitDescription(request.description);
  return (
    <article className="req-card">
      <Avatar name={request.author.name} />
      <div className="req-main">
        <div className="req-meta">
          <strong>{request.author.name}</strong>
          <span className="muted small">{timeAgo(request.createdAt)}</span>
          {request.status !== "OPEN" && <StatusBadge status={request.status} />}
        </div>
        <Link to={`/requests/${request.id}`} className="req-title">{title}</Link>
        <SkillTags skills={request.skills} />
      </div>
      {action && <div className="req-action">{action}</div>}
    </article>
  );
}

// «← Назад»: если страницу открыли по прямой ссылке, ведёт на ленту.
export function BackLink() {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <button className="back" onClick={() => (location.key === "default" ? navigate("/") : navigate(-1))}>
      <Icon.ArrowLeft width={18} height={18} /> Назад
    </button>
  );
}
