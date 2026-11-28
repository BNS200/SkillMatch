import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { Avatar, BackLink, Banner, ErrorBox, Loading, StateView, StatusBadge } from "../components.jsx";
import { useLoad } from "../hooks.js";
import { Icon } from "../icons.jsx";
import { pluralize, splitDescription, timeAgo } from "../utils.js";

// US-04 отклики автора, US-05 принятие (PENDING -> ACCEPTED).
export default function RequestExchanges() {
  const { id } = useParams();
  const navigate = useNavigate();
  const req = useLoad(() => api.request(id), [id]);
  const list = useLoad(() => api.requestExchanges(id), [id]);
  const [busyId, setBusyId] = useState(null);
  const [accepted, setAccepted] = useState(null);
  const [failure, setFailure] = useState(null);

  async function accept(exchange) {
    if (!window.confirm(`Принять отклик от ${exchange.responder.name}?`)) return;
    setBusyId(exchange.id);
    setFailure(null);
    try {
      setAccepted(await api.accept(exchange.id));
    } catch (error) {
      setFailure(error);
      list.reload();
    } finally {
      setBusyId(null);
    }
  }

  if (list.loading || req.loading) return <Loading />;
  if (list.error) return <ErrorBox error={list.error} onRetry={list.reload} title="Не удалось загрузить отклики" />;
  if (req.error) return <ErrorBox error={req.error} onRetry={req.reload} title="Запрос не загрузился" />;

  if (accepted) {
    return (
      <StateView
        tone="green"
        icon={<Icon.Check width={44} height={44} strokeWidth={3} />}
        title="Обмен принят!"
        text={`Статус обмена: ${accepted.status}`}
      >
        <button className="btn btn-primary btn-wide" onClick={() => navigate("/exchanges")}>
          Перейти к моим обменам
        </button>
      </StateView>
    );
  }

  const exchanges = list.data;
  const hasAccepted = exchanges.some((e) => e.status === "ACCEPTED");
  const { title } = splitDescription(req.data.description);

  return (
    <div>
      <BackLink />
      <div className="page-head">
        <h1>Отклики на мой запрос</h1>
        <span className="pill">{pluralize(exchanges.length, "отклик", "отклика", "откликов")}</span>
      </div>
      <p className="muted">{title}</p>

      {failure && <Banner tone="error">{failure.message}</Banner>}

      {exchanges.length === 0 ? (
        <StateView
          icon={<Icon.Mail width={44} height={44} />}
          title="Пока никто не откликнулся"
          text="Когда кто-то откликнется на ваш запрос, вы увидите его здесь"
        />
      ) : (
        <div className="list">
          {exchanges.map((e) => {
            const offers = e.responderSkills.map((s) => s.name).join(", ");
            return (
              <div className="req-card" key={e.id}>
                <Avatar name={e.responder.name} size={56} />
                <div className="req-main">
                  <strong className="person-name">{e.responder.name}</strong>
                  <div className="muted">
                    {offers ? `Предлагает: ${offers}` : `Откликнулся ${timeAgo(e.createdAt)}`}
                  </div>
                </div>
                <div className="req-action row-actions">
                  {e.status === "ACCEPTED" ? (
                    <>
                      <StatusBadge status="ACCEPTED" />
                      <Link className="btn btn-outline btn-sm" to={`/exchanges/${e.id}`}>Открыть обмен</Link>
                    </>
                  ) : hasAccepted ? (
                    <StatusBadge status={e.status} />
                  ) : (
                    <>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => accept(e)}
                        disabled={busyId !== null}
                      >
                        {busyId === e.id ? "Принимаем…" : "Принять"}
                      </button>
                      <button
                        className="btn btn-outline btn-sm"
                        disabled
                        title="Отклонение откликов появится в следующей итерации"
                      >
                        Отклонить
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
