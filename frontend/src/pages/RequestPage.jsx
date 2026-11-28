import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Avatar, BackLink, Banner, ErrorBox, Loading, SkillTags, StateView, StatusBadge } from "../components.jsx";
import { useLoad } from "../hooks.js";
import { Icon } from "../icons.jsx";
import { splitDescription, timeAgo } from "../utils.js";

// US-02 карточка запроса, US-03 отклик (PENDING).
export default function RequestPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(null);       // созданный Exchange: экран «Отклик отправлен!»
  const [failure, setFailure] = useState(null); // ошибка отправки: экран «Не удалось отправить отклик»

  const req = useLoad(() => api.request(id), [id]);
  const isAuthor = Boolean(user && req.data && req.data.authorId === user.id);

  // Есть ли уже мой отклик на этот запрос.
  const mine = useLoad(
    () => (user && !isAuthor ? api.myExchanges() : Promise.resolve([])),
    [user ? user.id : null, isAuthor]
  );

  async function respond() {
    setBusy(true);
    try {
      setSent(await api.respond(id));
    } catch (error) {
      setFailure(error);
      mine.reload();
    } finally {
      setBusy(false);
    }
  }

  if (req.loading) return <Loading />;
  if (req.error) return <ErrorBox error={req.error} onRetry={req.reload} title="Запрос не загрузился" />;

  if (sent) {
    return (
      <StateView
        icon={<Icon.Check width={44} height={44} strokeWidth={3} />}
        title="Отклик отправлен!"
        text={<>Ваш отклик на запрос отправлен. Статус: <u>{sent.status}</u></>}
      >
        <button className="btn btn-outline btn-wide" onClick={() => navigate("/")}>Вернуться к ленте</button>
      </StateView>
    );
  }

  if (failure) {
    const transient = failure.status === 0 || failure.status >= 500;
    return (
      <StateView
        tone="red"
        icon="!"
        title="Не удалось отправить отклик"
        text={transient ? "Пожалуйста, попробуйте позже" : failure.message}
      >
        <button className="btn btn-primary" onClick={() => setFailure(null)}>Вернуться к запросу</button>
      </StateView>
    );
  }

  const r = req.data;
  const { title, body } = splitDescription(r.description);
  const myExchange = (mine.data || []).find((e) => e.requestId === r.id && user && e.responderId === user.id);

  let action;
  if (!user) {
    action = (
      <Banner>
        <Icon.Info /> <span><Link to="/login" state={{ from: `/requests/${r.id}` }}>Войдите</Link>, чтобы откликнуться на запрос</span>
      </Banner>
    );
  } else if (isAuthor) {
    action = (
      <>
        <Banner><Icon.Info /> <span>Вы не можете откликнуться на свой запрос</span></Banner>
        <Link className="btn btn-outline btn-wide" to={`/requests/${r.id}/exchanges`}>Отклики на запрос</Link>
      </>
    );
  } else if (mine.loading) {
    action = <p className="muted">Загрузка…</p>;
  } else if (myExchange) {
    action = (
      <>
        <Banner><Icon.Info /> <span>Вы уже откликнулись на этот запрос. Статус: {myExchange.status}</span></Banner>
        <Link className="btn btn-outline btn-wide" to={`/exchanges/${myExchange.id}`}>Открыть обмен</Link>
      </>
    );
  } else if (r.status !== "OPEN") {
    action = <Banner><Icon.Info /> <span>Запрос закрыт для откликов</span></Banner>;
  } else {
    action = (
      <button className="btn btn-primary btn-wide" onClick={respond} disabled={busy}>
        <Icon.Send width={18} height={18} /> {busy ? "Отправляем…" : "Откликнуться"}
      </button>
    );
  }

  return (
    <div>
      <BackLink />
      <div className="person">
        <Avatar name={r.author.name} size={64} />
        <div className="person-info">
          <div className="person-name">{r.author.name}</div>
          <div className="muted">Опубликовано {timeAgo(r.createdAt)}</div>
        </div>
        {isAuthor && <span className="pill">Ваш запрос</span>}
        {r.status !== "OPEN" && <StatusBadge status={r.status} />}
      </div>

      <h1 className="detail-title">{title}</h1>
      <SkillTags skills={r.skills} />
      {body && (
        <>
          <h2 className="section">Описание</h2>
          <p className="description">{body}</p>
        </>
      )}
      <div className="actions">{action}</div>
    </div>
  );
}
