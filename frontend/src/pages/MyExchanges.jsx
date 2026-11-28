import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { Avatar, ErrorBox, Loading, SkillTags, StateView, StatusBadge } from "../components.jsx";
import { useLoad } from "../hooks.js";
import { Icon } from "../icons.jsx";
import { splitDescription } from "../utils.js";

export default function MyExchanges() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api.myExchanges(), []);

  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} title="Не удалось загрузить обмены" />;

  return (
    <div>
      <div className="page-head">
        <h1>Мои обмены</h1>
      </div>
      {data.length === 0 ? (
        <StateView
          icon={<Icon.Mail width={44} height={44} />}
          title="Пока нет обменов"
          text="Откликнитесь на запрос в ленте или дождитесь откликов на свой"
        >
          <Link className="btn btn-primary" to="/">Перейти к ленте</Link>
        </StateView>
      ) : (
        <div className="list">
          {data.map((e) => {
            const iResponded = e.responderId === user.id;
            const other = iResponded ? e.request.author : e.responder;
            return (
              <article className="req-card" key={e.id}>
                <Avatar name={other.name} />
                <div className="req-main">
                  <div className="req-meta">
                    <strong>{other.name}</strong>
                    <span className="muted small">
                      {iResponded ? "вы откликнулись" : "откликнулся на ваш запрос"}
                    </span>
                  </div>
                  <Link to={`/exchanges/${e.id}`} className="req-title">
                    {splitDescription(e.request.description).title}
                  </Link>
                  <SkillTags skills={e.request.skills} />
                </div>
                <div className="req-action">
                  <StatusBadge status={e.status} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
