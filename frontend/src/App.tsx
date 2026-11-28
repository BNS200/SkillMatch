import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRightLeft, Bell, Check, ChevronDown,
  CircleHelp, Filter, Home, LogOut, MessageCircle, Plus, Search, Send,
  Settings2, UserRound, Users, X,
} from 'lucide-react'

import { exchangesApi, profileApi, requestsApi, skillsApi } from '../api/endpoints'
import type {
  ExchangeDetail, ExchangeOut, ProfileOut, RequestOut, SkillOut,
} from '../api/types'
import { useAuth, DEMO_USERS } from '../auth/useAuth'
import { ApiError } from '../api/client'

type Screen =
  | 'feed' | 'create' | 'detail'
  | 'pending' | 'accepted'
  | 'myRequests' | 'requestResponses'
  | 'exchanges' | 'profile'

const navItems = [
  { id: 'feed' as const, label: 'Главная', icon: Home },
  { id: 'myRequests' as const, label: 'Мои запросы', icon: Send },
  { id: 'exchanges' as const, label: 'Мои обмены', icon: ArrowRightLeft },
  { id: 'pending' as const, label: 'Уведомления', icon: Bell },
  { id: 'profile' as const, label: 'Профиль', icon: UserRound },
]

// ----------------- UI-примитивы -----------------

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
      <span>SkillMatch</span><span className="brand-dot">•</span>
    </div>
  )
}

function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  return <span className={`avatar avatar-${size} avatar-fallback`} aria-label={name}>{initial}</span>
}

function Tag({ children }: { children: string }) {
  return <span className="tag">{children}</span>
}

function StatusChip({ status }: { status: string }) {
  return <span className={`status-chip status-${status.toLowerCase()}`}>{status}</span>
}

function Sidebar({ active, onNavigate }: { active: Screen; onNavigate: (s: Screen) => void }) {
  const current =
    active === 'detail' || active === 'create' || active === 'requestResponses' ? 'myRequests'
    : active === 'accepted' ? 'exchanges'
    : active
  return (
    <aside className="sidebar">
      <div className="sidebar-brand"><Brand /></div>
      <nav className="side-nav">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${current === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
            <span className="nav-icon-wrap"><Icon size={19} strokeWidth={1.8} /></span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom"><CircleHelp size={17} /><span>Помощь и поддержка</span></div>
    </aside>
  )
}

function Topbar({ userLabel, onProfile, onLogout }: { userLabel: string | null; onProfile: () => void; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const initials = (userLabel ?? '?').slice(0, 2).toUpperCase()
  return (
    <header className="topbar">
      <div className="topbar-left"><span className="mobile-brand"><Brand /></span></div>
      <div className="topbar-actions">
        <button className="avatar-button" onClick={() => setOpen((v) => !v)}>
          <span className="user-badge">{initials}</span><ChevronDown size={15} />
        </button>
        {open && (
          <div className="profile-menu">
            <div className="profile-menu-user">
              <span className="user-badge">{initials}</span>
              <div><b>{userLabel ?? 'Гость'}</b><small>Демо-пользователь</small></div>
            </div>
            <button onClick={() => { onProfile(); setOpen(false) }}><UserRound size={16} />Профиль</button>
            <button onClick={() => setOpen(false)}><Settings2 size={16} />Настройки</button>
            <button onClick={() => { onLogout(); setOpen(false) }}><LogOut size={16} />Выйти</button>
          </div>
        )}
      </div>
    </header>
  )
}

function LoginScreen({ onLogin }: { onLogin: (token: string) => void }) {
  return (
    <div className="success-wrap">
      <h1>Вход в SkillMatch</h1>
      <p style={{ marginBottom: 24 }}>Выберите демо-пользователя</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: 280 }}>
        {DEMO_USERS.map((u) => (
          <button key={u.token} className="primary-button" onClick={() => onLogin(u.token)}>
            Войти как {u.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return <button className="back-button" onClick={onClick}><ArrowLeft size={17} />Назад</button>
}

function StateBanner({ children, error, onRetry }: { children: React.ReactNode; error?: boolean; onRetry?: () => void }) {
  return (
    <div className={`state-banner ${error ? 'error' : ''}`}>
      <span>{children}</span>
      {onRetry && <button className="text-button" onClick={onRetry}>Повторить</button>}
    </div>
  )
}

// ----------------- Хук загрузки -----------------

function useApi<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  const reload = useCallback(() => setTick((t) => t + 1), [])

  useEffect(() => {
    let alive = true
    setLoading(true); setError(null)
    fn()
      .then((d) => { if (alive) setData(d) })
      .catch((e: Error) => { if (alive) setError(e.message) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return { data, loading, error, reload }
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'только что'
  if (m < 60) return `${m} мин. назад`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} ч. назад`
  return `${Math.floor(h / 24)} дн. назад`
}

// ----------------- Лента -----------------

function FeedScreen({ onOpen, onCreate }: { onOpen: (r: RequestOut) => void; onCreate: () => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Все')
  const { data, loading, error, reload } = useApi(() => requestsApi.list(false), [])
  const all = data ?? []

  const categories = useMemo(() => {
    const set = new Set<string>()
    all.forEach((r) => r.skills.forEach((s) => set.add(s.name)))
    return ['Все', ...Array.from(set).sort()]
  }, [all])

  const filtered = useMemo(() => all.filter((r) => {
    const hay = `${r.author.name} ${r.description} ${r.skills.map((s) => s.name).join(' ')}`.toLowerCase()
    return hay.includes(query.toLowerCase()) && (category === 'Все' || r.skills.some((s) => s.name === category))
  }), [all, query, category])

  return (
    <div className="page-content">
      <div className="feed-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по навыкам..." />
          {query && <button className="icon-only" onClick={() => setQuery('')}><X size={15} /></button>}
        </div>
        <div className="filter-row">
          {categories.map((c) => (
            <button key={c} className={`filter-chip ${category === c ? 'selected' : ''}`} onClick={() => setCategory(c)}>{c}</button>
          ))}
          <button className="filter-icon" aria-label="Фильтры"><Filter size={17} /></button>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <span className="eyebrow">НАЙДИТЕ ПАРТНЁРА</span>
          <h1>Доступные запросы</h1>
          <p>Обменивайтесь знаниями и развивайтесь вместе</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="primary-button" onClick={onCreate}><Plus size={16} />Создать</button>
          <span className="result-count">{filtered.length}</span>
        </div>
      </div>

      {loading && <StateBanner>Загрузка запросов…</StateBanner>}
      {error && <StateBanner error onRetry={reload}>Не удалось загрузить: {error}</StateBanner>}

      {!loading && !error && (
        <div className="request-list">
          {filtered.map((r) => (
            <article className="request-card" key={r.id}>
              <Avatar name={r.author.name} />
              <div className="request-main">
                <div className="request-meta">
                  <b>{r.author.name}</b>
                  <span>{timeAgo(r.createdAt)}</span>
                  {r.status !== 'OPEN' && <StatusChip status={r.status} />}
                </div>
                <button className="request-title" onClick={() => onOpen(r)}>{r.description}</button>
                <div className="tag-row">{r.skills.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
              </div>
              <button className="outline-button card-action" onClick={() => onOpen(r)}>Откликнуться</button>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="empty-search">
              <Search size={26} /><b>Ничего не найдено</b>
              <span>Попробуйте изменить запрос</span>
              <button className="text-button" onClick={() => { setQuery(''); setCategory('Все') }}>Сбросить</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ----------------- Создание запроса -----------------

function CreateScreen({ onBack, onCreated }: { onBack: () => void; onCreated: (r: RequestOut) => void }) {
  const { data: skills, loading } = useApi(() => skillsApi.list(), [])
  const [description, setDescription] = useState('')
  const [selected, setSelected] = useState<number[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  function toggle(id: number) {
    setSelected((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : (cur.length < 5 ? [...cur, id] : cur))
  }

  async function submit() {
    setSubmitting(true); setErr(null)
    try {
      const created = await requestsApi.create({ description: description.trim(), skillIds: selected })
      onCreated(created)
    } catch (e) {
      if (e instanceof ApiError) setErr(`${e.code}: ${e.message}`)
      else setErr((e as Error).message)
    } finally { setSubmitting(false) }
  }

  const descLen = description.trim().length
  const valid = descLen >= 10 && descLen <= 2000 && selected.length >= 1 && selected.length <= 5

  return (
    <div className="page-content detail-content">
      <BackButton onClick={onBack} />
      <h1>Создать запрос</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 620, marginTop: 12 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="eyebrow">ОПИСАНИЕ ({descLen}/2000, минимум 10)</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5}
            placeholder="Чему можете научить и что хотите получить взамен"
            style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', fontSize: 13, fontFamily: 'inherit' }} />
        </label>

        <div>
          <span className="eyebrow">НАВЫКИ (1–5)</span>
          {loading ? <StateBanner>Загрузка навыков…</StateBanner> : (
            <div className="tag-row" style={{ marginTop: 8 }}>
              {(skills ?? []).map((s) => (
                <button key={s.id}
                  className={`filter-chip ${selected.includes(s.id) ? 'selected' : ''}`}
                  onClick={() => toggle(s.id)}>
                  {s.name}
                </button>
              ))}
            </div>
          )}
          <small style={{ color: 'var(--muted)', fontSize: 11, marginTop: 6, display: 'block' }}>
            Выбрано: {selected.length}/5
          </small>
        </div>

        {err && <StateBanner error>{err}</StateBanner>}
        <button className="primary-button" disabled={!valid || submitting} onClick={submit}>
          {submitting ? 'Публикуем…' : 'Опубликовать'}
        </button>
      </div>
    </div>
  )
}

// ----------------- Деталь запроса -----------------

function DetailScreen({ requestId, currentUserId, onBack, onResponded }: {
  requestId: number
  currentUserId: number | null
  onBack: () => void
  onResponded: () => void
}) {
  const { data: request, loading, error, reload } = useApi(() => requestsApi.get(requestId), [requestId])
  const [sending, setSending] = useState(false)
  const [sendErr, setSendErr] = useState<string | null>(null)

  async function respond() {
    setSending(true); setSendErr(null)
    try {
      await exchangesApi.create(requestId)
      onResponded()
    } catch (e) {
      if (e instanceof ApiError) setSendErr(`${e.code}: ${e.message}`)
      else setSendErr((e as Error).message)
    } finally { setSending(false) }
  }

  if (loading) return <div className="page-content"><BackButton onClick={onBack} /><StateBanner>Загрузка…</StateBanner></div>
  if (error || !request) return (
    <div className="page-content"><BackButton onClick={onBack} /><StateBanner error onRetry={reload}>{error ?? 'Не найдено'}</StateBanner></div>
  )

  const isOwn = currentUserId !== null && request.authorId === currentUserId
  const notOpen = request.status !== 'OPEN'

  return (
    <div className="page-content detail-content">
      <BackButton onClick={onBack} />
      <div className="detail-profile">
        <Avatar name={request.author.name} size="lg" />
        <div>
          <b>{request.author.name}</b>
          <span>{timeAgo(request.createdAt)}</span>
        </div>
        {request.status !== 'OPEN' && <StatusChip status={request.status} />}
      </div>
      <div className="detail-body">
        <h1>{request.description}</h1>
        <div className="tag-row detail-tags">{request.skills.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>

        {isOwn ? (
          <p className="privacy-note">Это ваш запрос. Отклики смотрите в разделе «Мои запросы».</p>
        ) : notOpen ? (
          <p className="privacy-note">Запрос закрыт, откликнуться нельзя.</p>
        ) : (
          <button className="primary-button respond-button" onClick={respond} disabled={sending}>
            <Send size={18} />{sending ? 'Отправляем…' : 'Откликнуться'}
          </button>
        )}
        {sendErr && <StateBanner error>{sendErr}</StateBanner>}
        <p className="privacy-note">После отклика автор получит уведомление и сможет принять ваше предложение.</p>
      </div>
    </div>
  )
}

// ----------------- Success -----------------

function SuccessScreen({ type, onReturn }: { type: 'pending' | 'accepted'; onReturn: () => void }) {
  const accepted = type === 'accepted'
  return (
    <div className="success-wrap">
      <div className={`success-icon ${accepted ? 'success-green' : ''}`}><Check size={54} strokeWidth={2.5} /></div>
      <h1>{accepted ? 'Обмен принят!' : 'Отклик отправлен!'}</h1>
      <p>{accepted ? 'Обмен теперь активен.' : 'Статус вашего отклика: PENDING'}</p>
      <button className={accepted ? 'primary-button success-cta' : 'outline-button success-cta'} onClick={onReturn}>
        {accepted ? 'Перейти к моим обменам' : 'Вернуться к ленте'}{accepted && <ArrowRightLeft size={17} />}
      </button>
    </div>
  )
}

// ----------------- Мои запросы -----------------

function MyRequestsScreen({ onOpen, onOpenResponses, onCreate }: {
  onOpen: (r: RequestOut) => void
  onOpenResponses: (r: RequestOut) => void
  onCreate: () => void
}) {
  const { data, loading, error, reload } = useApi(() => requestsApi.list(true), [])
  const all = data ?? []
  return (
    <div className="page-content">
      <div className="section-heading">
        <div><span className="eyebrow">ВАШИ ПУБЛИКАЦИИ</span><h1>Мои запросы</h1><p>Все ваши запросы и отклики на них</p></div>
        <button className="primary-button" onClick={onCreate}><Plus size={16} />Создать</button>
      </div>
      {loading && <StateBanner>Загрузка…</StateBanner>}
      {error && <StateBanner error onRetry={reload}>{error}</StateBanner>}
      {!loading && !error && (
        <div className="request-list">
          {all.map((r) => (
            <article className="request-card" key={r.id}>
              <div className="request-main" style={{ paddingBottom: 0 }}>
                <div className="request-meta">
                  <b>{timeAgo(r.createdAt)}</b>
                  <StatusChip status={r.status} />
                </div>
                <button className="request-title" onClick={() => onOpen(r)}>{r.description}</button>
                <div className="tag-row">{r.skills.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="outline-button" onClick={() => onOpenResponses(r)}><Users size={15} />Отклики</button>
              </div>
            </article>
          ))}
          {all.length === 0 && (
            <div className="empty-search"><Send size={26} /><b>Пока нет запросов</b>
              <button className="text-button" onClick={onCreate}>Создать первый</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ----------------- Отклики на мой запрос -----------------

function RequestResponsesScreen({ request, onBack, onAccepted }: {
  request: RequestOut
  onBack: () => void
  onAccepted: () => void
}) {
  const { data, loading, error, reload } = useApi(() => exchangesApi.listForRequest(request.id), [request.id])
  const list = data ?? []
  const [busy, setBusy] = useState<number | null>(null)
  const [actionErr, setActionErr] = useState<string | null>(null)

  async function accept(ex: ExchangeOut) {
    setBusy(ex.id); setActionErr(null)
    try {
      await exchangesApi.accept(ex.id)
      onAccepted()
    } catch (e) {
      if (e instanceof ApiError) setActionErr(`${e.code}: ${e.message}`)
      else setActionErr((e as Error).message)
    } finally { setBusy(null) }
  }

  return (
    <div className="page-content responses-content">
      <BackButton onClick={onBack} />
      <div className="responses-heading">
        <div><span className="eyebrow">ОТКЛИКИ</span><h1>На ваш запрос</h1><p>{request.description.slice(0, 100)}</p></div>
        <span className="count-pill">{list.length}</span>
      </div>
      {actionErr && <StateBanner error>{actionErr}</StateBanner>}
      {loading && <StateBanner>Загрузка…</StateBanner>}
      {error && <StateBanner error onRetry={reload}>{error}</StateBanner>}
      {!loading && !error && (
        <div className="candidate-list">
          {list.map((ex) => (
            <article className="candidate-card" key={ex.id}>
              <Avatar name={ex.responder.name} size="lg" />
              <div className="candidate-info">
                <b>{ex.responder.name}</b>
                <span>Знает: {ex.responderSkills.map((s) => s.name).join(', ') || '—'}</span>
                <small>{timeAgo(ex.createdAt)} · <StatusChip status={ex.status} /></small>
              </div>
              <div className="candidate-actions">
                {ex.status === 'PENDING' && (
                  <button className="primary-button" onClick={() => accept(ex)} disabled={busy === ex.id}>
                    <Check size={16} />{busy === ex.id ? '…' : 'Принять'}
                  </button>
                )}
                {ex.status === 'ACCEPTED' && <small className="accepted-label"><i />Принят</small>}
              </div>
            </article>
          ))}
          {list.length === 0 && (
            <div className="empty-search"><Users size={27} /><b>Откликов пока нет</b><span>Как только кто-то откликнется, появится здесь</span></div>
          )}
        </div>
      )}
    </div>
  )
}

// ----------------- Мои обмены -----------------

function ExchangesScreen({ onOpen }: { onOpen: (ex: ExchangeDetail) => void }) {
  const { data, loading, error, reload } = useApi(() => exchangesApi.listMine(), [])
  const list = data ?? []
  return (
    <div className="page-content">
      <div className="section-heading"><div><span className="eyebrow">СОВМЕСТНОЕ ОБУЧЕНИЕ</span><h1>Мои обмены</h1><p>Ваши отклики и отклики на ваши запросы</p></div></div>
      {loading && <StateBanner>Загрузка…</StateBanner>}
      {error && <StateBanner error onRetry={reload}>{error}</StateBanner>}
      {!loading && !error && list.length === 0 && (
        <div className="empty-search"><ArrowRightLeft size={26} /><b>Пока нет обменов</b></div>
      )}
      {list.map((ex) => (
        <div className="exchange-card" key={ex.id} style={{ marginBottom: 12 }}>
          <Avatar name={ex.responder.name} />
          <div>
            <b>{ex.request.skills.map((s) => s.name).join(' ↔ ')}</b>
            <span>Отклик от {ex.responder.name} · {timeAgo(ex.createdAt)}</span>
            <small className="accepted-label"><i /><StatusChip status={ex.status} /></small>
          </div>
          <button className="outline-button" onClick={() => onOpen(ex)}><MessageCircle size={16} />Открыть</button>
        </div>
      ))}
    </div>
  )
}

function ExchangeDetailScreen({ exchangeId, onBack }: { exchangeId: number; onBack: () => void }) {
  const { data, loading, error, reload } = useApi(() => exchangesApi.get(exchangeId), [exchangeId])
  if (loading) return <div className="page-content"><BackButton onClick={onBack} /><StateBanner>Загрузка…</StateBanner></div>
  if (error || !data) return <div className="page-content"><BackButton onClick={onBack} /><StateBanner error onRetry={reload}>{error ?? '—'}</StateBanner></div>

  return (
    <div className="page-content detail-content">
      <BackButton onClick={onBack} />
      <h1>Обмен #{data.id}</h1>
      <div className="detail-info" style={{ marginTop: 12 }}>
        <div><span>Статус</span><StatusChip status={data.status} /></div>
        <div><span>Откликнувшийся</span><b>{data.responder.name}</b></div>
        <div><span>Автор запроса</span><b>{data.request.author.name}</b></div>
        <div><span>Создан</span><b>{timeAgo(data.createdAt)}</b></div>
      </div>
      <section className="description-block" style={{ marginTop: 20 }}>
        <h2>Запрос</h2>
        <p>{data.request.description}</p>
        <div className="tag-row">{data.request.skills.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
      </section>
    </div>
  )
}

// ----------------- Профиль -----------------

function ProfileScreen({ onUpdated }: { onUpdated: () => void }) {
  const { data: profile, loading, error, reload } = useApi(() => profileApi.me(), [])
  const { data: skills } = useApi(() => skillsApi.list(), [])
  const [editing, setEditing] = useState(false)
  const [knows, setKnows] = useState<number[]>([])
  const [learns, setLearns] = useState<number[]>([])
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (profile) {
      setKnows(profile.skills.knows.map((s) => s.id))
      setLearns(profile.skills.learns.map((s) => s.id))
    }
  }, [profile])

  async function save() {
    setSaving(true); setErr(null)
    try {
      await profileApi.putSkills(knows, learns)
      setEditing(false)
      reload(); onUpdated()
    } catch (e) {
      if (e instanceof ApiError) setErr(`${e.code}: ${e.message}`)
      else setErr((e as Error).message)
    } finally { setSaving(false) }
  }

  if (loading) return <div className="page-content"><StateBanner>Загрузка…</StateBanner></div>
  if (error || !profile) return <div className="page-content"><StateBanner error onRetry={reload}>{error ?? '—'}</StateBanner></div>

  const skillName = (id: number) => skills?.find((s) => s.id === id)?.name ?? `#${id}`
  const toggle = (arr: number[], setArr: (v: number[]) => void, id: number) => {
    setArr(arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id])
  }

  return (
    <div className="page-content profile-content">
      <span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span>
      <h1>Мой профиль</h1>
      <div className="profile-card">
        <div className="profile-cover" />
        <Avatar name={profile.name} size="xl" />
        <div className="profile-details">
          <h2>{profile.name}</h2>
          <p>{profile.email} · {profile.telegram} · завершено: {profile.completedCount}</p>
          <div className="tag-row">{profile.skills.knows.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
          <div className="tag-row">{profile.skills.learns.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
          {!editing && <button className="outline-button" onClick={() => setEditing(true)}>Редактировать навыки</button>}
        </div>
      </div>

      {editing && (
        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <span className="eyebrow">ЗНАЮ ({knows.length})</span>
            <div className="tag-row">
              {(skills ?? []).map((s) => (
                <button key={s.id} className={`filter-chip ${knows.includes(s.id) ? 'selected' : ''}`}
                  onClick={() => toggle(knows, setKnows, s.id)}>{s.name}</button>
              ))}
            </div>
          </div>
          <div>
            <span className="eyebrow">УЧУ ({learns.length})</span>
            <div className="tag-row">
              {(skills ?? []).map((s) => (
                <button key={s.id} className={`filter-chip ${learns.includes(s.id) ? 'selected' : ''}`}
                  onClick={() => toggle(learns, setLearns, s.id)}>{s.name}</button>
              ))}
            </div>
          </div>
          {err && <StateBanner error>{err}</StateBanner>}
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="primary-button" onClick={save} disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить'}</button>
            <button className="outline-button" onClick={() => setEditing(false)}>Отмена</button>
          </div>
          <small style={{ color: 'var(--muted)' }}>
            Показ названий: {knows.slice(0, 3).map(skillName).join(', ')}…
          </small>
        </div>
      )}
    </div>
  )
}

// ----------------- Корень -----------------

export default function App() {
  const { token, label, login, logout } = useAuth()
  const [screen, setScreen] = useState<Screen>('feed')
  const [selectedRequest, setSelectedRequest] = useState<RequestOut | null>(null)
  const [selectedExchangeId, setSelectedExchangeId] = useState<number | null>(null)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)

  useEffect(() => {
    if (!token) { setCurrentUserId(null); return }
    profileApi.me().then((p) => setCurrentUserId(p.id)).catch(() => setCurrentUserId(null))
  }, [token])

  if (!token) return <LoginScreen onLogin={login} />

  const nav = (s: Screen) => setScreen(s)

  return (
    <div className="app-shell">
      <Sidebar active={screen} onNavigate={nav} />
      <main className="main-area">
        <Topbar userLabel={label} onProfile={() => setScreen('profile')} onLogout={logout} />
        <div className="screen-area" key={screen}>
          {screen === 'feed' && (
            <FeedScreen
              onOpen={(r) => { setSelectedRequest(r); setScreen('detail') }}
              onCreate={() => setScreen('create')} />
          )}
          {screen === 'create' && (
            <CreateScreen
              onBack={() => setScreen('feed')}
              onCreated={(r) => { setSelectedRequest(r); setScreen('detail') }} />
          )}
          {screen === 'detail' && selectedRequest && (
            <DetailScreen
              requestId={selectedRequest.id}
              currentUserId={currentUserId}
              onBack={() => setScreen('feed')}
              onResponded={() => setScreen('pending')} />
          )}
          {screen === 'pending' && <SuccessScreen type="pending" onReturn={() => setScreen('feed')} />}
          {screen === 'accepted' && <SuccessScreen type="accepted" onReturn={() => setScreen('exchanges')} />}
          {screen === 'myRequests' && (
            <MyRequestsScreen
              onOpen={(r) => { setSelectedRequest(r); setScreen('detail') }}
              onOpenResponses={(r) => { setSelectedRequest(r); setScreen('requestResponses') }}
              onCreate={() => setScreen('create')} />
          )}
          {screen === 'requestResponses' && selectedRequest && (
            <RequestResponsesScreen
              request={selectedRequest}
              onBack={() => setScreen('myRequests')}
              onAccepted={() => setScreen('accepted')} />
          )}
          {screen === 'exchanges' && (
            <ExchangesScreen
              onOpen={(ex) => { setSelectedExchangeId(ex.id); setScreen('exchanges' /* см. ниже */) }} />
          )}
          {/* временно: показываем деталь обмена отдельным условием */}
          {screen === 'exchanges' && selectedExchangeId !== null && (
            <ExchangeDetailScreen exchangeId={selectedExchangeId} onBack={() => setSelectedExchangeId(null)} />
          )}
          {screen === 'profile' && <ProfileScreen onUpdated={() => {}} />}
        </div>
      </main>
      <nav className="mobile-nav">
        {navItems.slice(0, 4).map(({ id, label: l, icon: Icon }) => (
          <button key={id} className={screen === id ? 'active' : ''} onClick={() => nav(id)}>
            <Icon size={20} /><span>{l}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}