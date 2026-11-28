import { api } from "../api.js";
import { useParams } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { Avatar, BackLink, Banner, ErrorBox, Loading, SkillTags, StatusBadge } from "../components.jsx";
import { useLoad } from "../hooks.js";
import { Icon } from "../icons.jsx";
import { splitDescription } from "../utils.js";

// Экран обмена: активный Exchange (после принятия статус ACCEPTED).
export default function ExchangePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.exchange(id), [id]);

  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} title="Не удалось загрузить обмен" />;

  const request = data.request;
  const { title, body } = splitDescription(request.description);
  const isResponder = data.responderId === user.id;

  return (
    <div>
      <BackLink />
      <div className="page-head">
        <h1>Обмен №{data.id}</h1>
        <StatusBadge status={data.status} />
      </div>

      {data.status === "ACCEPTED" ? (
        <Banner tone="success"><Icon.Check width={18} height={18} /> <span>Обмен принят: статус ACCEPTED</span></Banner>
      ) : (
        <Banner><Icon.Info /> <span>Отклик ожидает решения автора запроса. Статус: {data.status}</span></Banner>
      )}

      <div className="duo">
        <div className="person">
          <Avatar name={request.author.name} size={52} />
          <div className="person-info">
            <div className="muted small">Автор запроса{!isResponder && " (вы)"}</div>
            <div className="person-name">{request.author.name}</div>
          </div>
        </div>
        <div className="person">
          <Avatar name={data.responder.name} size={52} />
          <div className="person-info">
            <div className="muted small">Откликнулся{isResponder && " (вы)"}</div>
            <div className="person-name">{data.responder.name}</div>
          </div>
        </div>
      </div>

      <h2 className="section">{title}</h2>
      <SkillTags skills={request.skills} />
      {body && <p className="description">{body}</p>}
      <p className="muted small">Подтверждение завершения обмена появится в следующей итерации.</p>
    </div>
  );
}
