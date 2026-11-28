import { Link } from "react-router-dom";
import { api } from "../api.js";
import { ErrorBox, Loading, RequestCard, StateView } from "../components.jsx";
import { useLoad } from "../hooks.js";
import { Icon } from "../icons.jsx";

export default function MyRequests() {
  const { data, error, loading, reload } = useLoad(() => api.myRequests(), []);

  if (loading) return <Loading label="Загрузка запросов…" />;
  if (error) return <ErrorBox error={error} onRetry={reload} title="Не удалось загрузить запросы" />;

  return (
    <div>
      <div className="page-head">
        <h1>Мои запросы</h1>
        <Link to="/requests/new" className="btn btn-primary btn-sm">Новый запрос</Link>
      </div>
      {data.length === 0 ? (
        <StateView
          icon={<Icon.SearchBig width={44} height={44} />}
          title="У вас пока нет запросов"
          text="Создайте запрос, и другие пользователи смогут на него откликнуться"
        >
          <Link className="btn btn-primary" to="/requests/new">Создать запрос</Link>
        </StateView>
      ) : (
        <div className="list">
          {data.map((r) => (
            <RequestCard
              key={r.id}
              request={r}
              action={
                <Link to={`/requests/${r.id}/exchanges`} className="btn btn-outline btn-sm">Отклики</Link>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
