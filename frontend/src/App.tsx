import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, ArrowRightLeft, Bell, Check, ChevronDown,
  CircleHelp, Filter, Home, LogOut, MessageCircle, Plus, Search, Send,
  Settings2, UserRound, Users, X,
} from 'lucide-react'

import { requestsApi } from '../api/requests'
import { placeholdersApi, type Candidate, type Exchange, type Me } from '../api/placeholders'
import { loadAuthToken } from '../api/client'
import type { RequestOut } from '../api/types'
import { useApi } from '../hooks/useApi'
import { timeAgo } from '../utils/time'

type Screen = 'feed' | 'create' | 'detail' | 'pending' | 'responses' | 'accepted' | 'exchanges' | 'profile'

const navItems = [
  { id: 'feed' as const, label: 'Главная', icon: Home },
  { id: 'responses' as const, label: 'Мои запросы', icon: Send },
  { id: 'exchanges' as const, label: 'Мои обмены', icon: ArrowRightLeft },
  { id: 'pending' as const, label: 'Уведомления', icon: Bell, badge: '2' },
  { id: 'profile' as const, label: 'Профиль', icon: UserRound },
]

// ---------- UI-примитивы ----------

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
      <span>SkillMatch</span><span className="brand-dot">•</span>
    </div>
  )
}

function Avatar({ src, name, size = 'md' }: { src?: string | null; name: string; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  if (!src) {
    return (
      <span className={`avatar avatar-${size} avatar-fallback`} aria-label={name}>
        {initial}
      </span>
    )
  }
  return <img className={`avatar avatar-${size}`} src={src} alt={name} />
}

function Tag({ children }: { children: string }) {
  return <span className="tag">{children}</span>
}

function Sidebar({ active, onNavigate }: { active: Screen; onNavigate: (s: Screen) => void }) {
  const current = active === 'detail' || active === 'create' ? 'feed' : active
  return (
    <aside className="sidebar">
      <div className="sidebar-brand"><Brand /></div>
      <nav className="side-nav" aria-label="Основная навигация">
        {navItems.map(({ id, label, icon: Icon, badge }) => (
          <button key={id} className={`nav-item ${current === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
            <span className="nav-icon-wrap"><Icon size={19} strokeWidth={1.8} />{badge && <i className="nav-badge">{badge}</i>}</span>
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom"><CircleHelp size={17} /><span>Помощь и поддержка</span></div>
    </aside>
  )
}

function Topbar({ onProfile }: { onProfile: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <header className="topbar">
      <div className="topbar-left"><span className="mobile-brand"><Brand /></span></div>
      <div className="topbar-actions">
        <button className="avatar-button" onClick={() => setOpen((v) => !v)} aria-label="Открыть меню профиля">
          <span className="user-badge">АК</span><ChevronDown size={15} />
        </button>
        {open && (
          <div className="profile-menu">
            <div className="profile-menu-user"><span className="user-badge">АК</span><div><b>Алексей К.</b><small>Мой профиль</small></div></div>
            <button onClick={() => { onProfile(); setOpen(false) }}><UserRound size={16} />Профиль</button>
            <button onClick={() => setOpen(false)}><Settings2 size={16} />Настройки</button>
            <button onClick={() => setOpen(false)}><LogOut size={16} />Выйти</button>
          </div>
        )}
      </div>
    </header>
  )
}

function BackButton({ onClick }: { onClick: () => void }) {
  return <button className="back-button" onClick={onClick}><ArrowLeft size={17} />Назад</button>
}

function SlidersIcon() {
  return <Filter size={17} strokeWidth={1.9} />
}

// ---------- Экран ленты ----------

function FeedScreen({ onOpen, onCreate }: { onOpen: (r: RequestOut) => void; onCreate: () => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Все')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const { data, loading, error, reload } = useApi(() => requestsApi.list(false), [])

  const all = data ?? []

  // Категории строим из реальных навыков, пришедших с бэка
  const categories = useMemo(() => {
    const set = new Set<string>()
    all.forEach((r) => r.skills.forEach((s) => set.add(s.name)))
    return ['Все', ...Array.from(set)]
  }, [all])

  const filtered = useMemo(() => {
    return all.filter((item) => {
      const hay = `${item.author.name} ${item.description} ${item.skills.map((s) => s.name).join(' ')}`.toLowerCase()
      const matchesText = hay.includes(query.toLowerCase())
      const matchesCategory = category === 'Все' || item.skills.some((s) => s.name === category)
      return matchesText && matchesCategory
    })
  }, [all, query, category])

  return (
    <div className="page-content">
      <div className="feed-toolbar">
        <div className="search-box">
          <Search size={18} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск по навыкам..." aria-label="Поиск по навыкам" />
          {query && <button className="icon-only" onClick={() => setQuery('')} aria-label="Очистить поиск"><X size={15} /></button>}
        </div>
        <div className="filter-row">
          {categories.map((item) => (
            <button key={item} className={`filter-chip ${category === item ? 'selected' : ''}`} onClick={() => setCategory(item)}>{item}</button>
          ))}
          <button className={`filter-icon ${filtersOpen ? 'selected' : ''}`} onClick={() => setFiltersOpen((v) => !v)} aria-label="Дополнительные фильтры"><SlidersIcon /></button>
        </div>
      </div>

      {filtersOpen && (
        <div className="filter-panel">
          <div><b>Дополнительные фильтры</b><span>Показывать активные запросы от пользователей онлайн</span></div>
          <button className="toggle-pill" onClick={(e) => e.currentTarget.classList.toggle('on')} aria-label="Только онлайн"><span /></button>
        </div>
      )}

      <div className="section-heading">
        <div>
          <span className="eyebrow">НАЙДИТЕ ПАРТНЁРА</span>
          <h1>Доступные запросы</h1>
          <p>Обменивайтесь знаниями и развивайтесь вместе</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="primary-button" onClick={onCreate}><Plus size={16} />Создать запрос</button>
          <span className="result-count">{filtered.length} запроса</span>
        </div>
      </div>

      {loading && <div className="state-banner">Загрузка запросов…</div>}
      {error && (
        <div className="state-banner error">
          Не удалось загрузить: {error}
          <button className="text-button" onClick={reload}>Повторить</button>
        </div>
      )}

      {!loading && !error && (
        <div className="request-list">
          {filtered.map((item) => (
            <article className="request-card" key={item.id}>
              <Avatar src={item.author.avatarUrl} name={item.author.name} />
              <div className="request-main">
                <div className="request-meta">
                  <b>{item.author.name}</b>
                  <span>{timeAgo(item.createdAt)}</span>
                </div>
                <button className="request-title" onClick={() => onOpen(item)}>{item.description}</button>
                <div className="tag-row">{item.skills.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
              </div>
              <button className="outline-button card-action" onClick={() => onOpen(item)}>Откликнуться</button>
            </article>
          ))}
          {filtered.length === 0 && (
            <div className="empty-search">
              <Search size={26} />
              <b>Ничего не найдено</b>
              <span>Попробуйте изменить запрос или выбрать другую категорию</span>
              <button className="text-button" onClick={() => { setQuery(''); setCategory('Все') }}>Сбросить фильтры</button>
            </div>
          )}
        </div>
      )}
      <div className="load-more"><span />Вы посмотрели все доступные запросы<span /></div>
    </div>
  )
}

// ---------- Экран создания запроса ----------

function CreateScreen({ onBack, onCreated }: { onBack: () => void; onCreated: (r: RequestOut) => void }) {
  const [description, setDescription] = useState('')
  const [skillIds, setSkillIds] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function submit() {
    setSubmitting(true)
    setErr(null)
    try {
      const ids = skillIds.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && n > 0)
      if (!description.trim() || ids.length === 0) {
        throw new Error('Заполните описание и укажите хотя бы один skillId')
      }
      const created = await requestsApi.create({ description: description.trim(), skillIds: ids })
      onCreated(created)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page-content detail-content">
      <BackButton onClick={onBack} />
      <h1>Создать запрос</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 620 }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="eyebrow">ОПИСАНИЕ</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            placeholder="Чему можете научить и что хотите получить взамен"
            style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', fontSize: 13, fontFamily: 'inherit' }}
          />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="eyebrow">SKILL IDS (через запятую)</span>
          <input
            value={skillIds}
            onChange={(e) => setSkillIds(e.target.value)}
            placeholder="1, 2, 3"
            style={{ padding: 12, borderRadius: 10, border: '1px solid var(--border)', fontSize: 13, fontFamily: 'inherit' }}
          />
          <small style={{ color: 'var(--muted)', fontSize: 11 }}>
            TODO: заменить на выбор навыков из <code>GET /api/v1/skills</code> (пока ручки нет).
          </small>
        </label>
        {err && <div className="state-banner error">{err}</div>}
        <button className="primary-button" disabled={submitting} onClick={submit}>
          {submitting ? 'Публикуем…' : 'Опубликовать'}
        </button>
      </div>
    </div>
  )
}

// ---------- Экран детали ----------

function DetailScreen({ requestId, onBack, onRespond }: { requestId: number; onBack: () => void; onRespond: () => void }) {
  const { data: request, loading, error } = useApi(() => requestsApi.get(requestId), [requestId])
  const [sending, setSending] = useState(false)
  const [sendErr, setSendErr] = useState<string | null>(null)

  async function respond() {
    setSending(true)
    setSendErr(null)
    try {
      await placeholdersApi.respond(requestId, '')
      onRespond()
    } catch (e) {
      setSendErr((e as Error).message)
    } finally {
      setSending(false)
    }
  }

  if (loading) return <div className="page-content"><BackButton onClick={onBack} /><div className="state-banner">Загрузка…</div></div>
  if (error || !request) return (
    <div className="page-content"><BackButton onClick={onBack} /><div className="state-banner error">Не удалось загрузить запрос: {error}</div></div>
  )

  return (
    <div className="page-content detail-content">
      <BackButton onClick={onBack} />
      <div className="detail-profile">
        <Avatar src={request.author.avatarUrl} name={request.author.name} size="lg" />
        <div><b>{request.author.name}</b><span>{timeAgo(request.createdAt)}</span></div>
      </div>
      <div className="detail-body">
        <h1>{request.description}</h1>
        <div className="tag-row detail-tags">{request.skills.map((s) => <Tag key={s.id}>{s.name}</Tag>)}</div>
        <button className="primary-button respond-button" onClick={respond} disabled={sending}>
          <Send size={18} />{sending ? 'Отправляем…' : 'Откликнуться'}
        </button>
        {sendErr && <div className="state-banner error" style={{ marginTop: 12 }}>{sendErr}</div>}
        <p className="privacy-note">После отклика автор получит уведомление и сможет принять ваше предложение.</p>
      </div>
    </div>
  )
}

// ---------- Success ----------

function SuccessScreen({ type, onReturn }: { type: 'pending' | 'accepted'; onReturn: () => void }) {
  const accepted = type === 'accepted'
  return (
    <div className="success-wrap">
      <div className={`success-icon ${accepted ? 'success-green' : ''}`}><Check size={54} strokeWidth={2.5} /></div>
      <div className={`spark spark-one ${accepted ? 'blue' : ''}`} /><div className={`spark spark-two ${accepted ? 'blue' : ''}`} /><div className={`spark spark-three ${accepted ? 'blue' : ''}`} />
      <h1>{accepted ? 'Обмен принят!' : 'Отклик отправлен!'}</h1>
      <p>{accepted ? <>Теперь вы можете начать обучение<br className="desktop-break" /> и использовать чат для общения.</> : <>Ваш отклик на запрос<br className="desktop-break" /> отправлен. Статус: <b className="underlined">PENDING</b></>}</p>
      <button className={accepted ? 'primary-button success-cta' : 'outline-button success-cta'} onClick={onReturn}>
        {accepted ? 'Перейти к моим обменам' : 'Вернуться к ленте'}{accepted && <ArrowRightLeft size={17} />}
      </button>
    </div>
  )
}

// ---------- Отклики ----------

function ResponsesScreen({ onAccept }: { onAccept: () => void }) {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<Record<number, 'new' | 'declined'>>({})

  useEffect(() => {
    let alive = true
    placeholdersApi.listCandidates(0)
      .then((list) => { if (alive) setCandidates(list) })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  async function accept(id: number) {
    await placeholdersApi.acceptResponse(id)
    onAccept()
  }
  async function decline(id: number) {
    await placeholdersApi.declineResponse(id)
    setStatus((s) => ({ ...s, [id]: 'declined' }))
  }

  const visible = candidates.filter((c) => status[c.id] !== 'declined')

  return (
    <div className="page-content responses-content">
      <div className="responses-heading">
        <div><span className="eyebrow">ВАШИ ПУБЛИКАЦИИ</span><h1>Отклики на мой запрос</h1><p>Люди, которые хотят обменяться знаниями с вами</p></div>
        <span className="count-pill">{visible.length} отклика</span>
      </div>
      <div className="candidate-list">
        {loading && <div className="state-banner">Загрузка…</div>}
        {!loading && visible.map((c) => (
          <article className="candidate-card" key={c.id}>
            <Avatar src={c.user.avatarUrl} name={c.user.name} size="lg" />
            <div className="candidate-info"><b>{c.user.name}</b><span>Предлагает: {c.skill}</span><small>Готов(а) начать обучение</small></div>
            <div className="candidate-actions">
              <button className="primary-button" onClick={() => accept(c.id)}><Check size={16} />Принять</button>
              <button className="outline-button" onClick={() => decline(c.id)}>Отклонить</button>
            </div>
          </article>
        ))}
        {!loading && visible.length === 0 && (
          <div className="empty-search"><Users size={27} /><b>Пока нет новых откликов</b><span>Новые предложения появятся здесь</span></div>
        )}
      </div>
    </div>
  )
}

// ---------- Обмены ----------

function ExchangesScreen({ onGo }: { onGo: () => void }) {
  const { data, loading } = useApi(() => placeholdersApi.listExchanges(), [])
  const list: Exchange[] = data ?? []
  return (
    <div className="page-content">
      <div className="section-heading"><div><span className="eyebrow">СОВМЕСТНОЕ ОБУЧЕНИЕ</span><h1>Мои обмены</h1><p>Ваши активные и завершённые обмены знаниями</p></div></div>
      {loading && <div className="state-banner">Загрузка…</div>}
      {!loading && list.length === 0 && (
        <div className="empty-search"><ArrowRightLeft size={27} /><b>Пока нет обменов</b><span>Примите отклик, чтобы начать первый обмен</span></div>
      )}
      {list.map((ex) => (
        <div className="exchange-card" key={ex.id} style={{ marginBottom: 12 }}>
          <span className="exchange-avatar-stack">
            <Avatar src={ex.peer.avatarUrl} name={ex.peer.name} />
          </span>
          <div><b>{ex.mySkill} ↔ {ex.theirSkill}</b><span>Обмен с {ex.peer.name}</span><small className="accepted-label"><i />Активный обмен</small></div>
          <button className="outline-button" onClick={onGo}><MessageCircle size={16} />Открыть чат</button>
        </div>
      ))}
    </div>
  )
}

// ---------- Профиль ----------

function ProfileScreen() {
  const { data: me, loading } = useApi<Me>(() => placeholdersApi.getMe(), [])
  return (
    <div className="page-content profile-content">
      <span className="eyebrow">ЛИЧНЫЙ КАБИНЕТ</span>
      <h1>Мой профиль</h1>
      {loading ? <div className="state-banner">Загрузка…</div> : me && (
        <div className="profile-card">
          <div className="profile-cover" />
          <Avatar src={me.avatarUrl} name={me.name} size="xl" />
          <div className="profile-details">
            <h2>{me.name}</h2>
            <p>SkillMatch</p>
            <div className="tag-row">{me.skills.map((s) => <Tag key={s}>{s}</Tag>)}</div>
            <button className="outline-button">Редактировать профиль</button>
          </div>
        </div>
      )}
    </div>
  )
}

// ---------- Корень ----------

export default function App() {
  const [screen, setScreen] = useState<Screen>('feed')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  useEffect(() => { loadAuthToken() }, [])

  const navigate = (next: Screen) => setScreen(next)
  const openRequest = (r: RequestOut) => { setSelectedId(r.id); setScreen('detail') }
  const goBack = () => setScreen('feed')

  return (
    <div className="app-shell">
      <Sidebar active={screen} onNavigate={navigate} />
      <main className="main-area">
        <Topbar onProfile={() => setScreen('profile')} />
        <div className="screen-area" key={screen}>
          {screen === 'feed' && <FeedScreen onOpen={openRequest} onCreate={() => setScreen('create')} />}
          {screen === 'create' && <CreateScreen onBack={goBack} onCreated={(r) => { setSelectedId(r.id); setScreen('detail') }} />}
          {screen === 'detail' && selectedId !== null && (
            <DetailScreen requestId={selectedId} onBack={goBack} onRespond={() => setScreen('pending')} />
          )}
          {screen === 'pending' && <SuccessScreen type="pending" onReturn={() => setScreen('feed')} />}
          {screen === 'responses' && <ResponsesScreen onAccept={() => setScreen('accepted')} />}
          {screen === 'accepted' && <SuccessScreen type="accepted" onReturn={() => setScreen('exchanges')} />}
          {screen === 'exchanges' && <ExchangesScreen onGo={() => setScreen('accepted')} />}
          {screen === 'profile' && <ProfileScreen />}
        </div>
      </main>
      <nav className="mobile-nav" aria-label="Мобильная навигация">
        {navItems.slice(0, 4).map(({ id, label, icon: Icon }) => (
          <button key={id} className={screen === id ? 'active' : ''} onClick={() => navigate(id)}>
            <Icon size={20} /><span>{label === 'Уведомления' ? 'Отклики' : label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}