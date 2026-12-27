import { useCallback, useEffect, useState } from 'react'
import { Activity, CreditCard, LayoutDashboard, LogOut, Megaphone, Menu, Moon, ScrollText, Settings as SettingsIcon, ShieldCheck, Sun, Users as UsersIcon } from 'lucide-react'
import { app, modules } from './app.config.js'
import { api, refresh, setSignedOutHandler, setToken } from './lib/api.js'
import { ToastProvider } from './ui.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ModulePage from './pages/ModulePage.jsx'
import Users from './pages/Users.jsx'
import { Audit, Broadcast, Settings, Subscriptions, System } from './pages/SystemPages.jsx'
import Security from './pages/Security.jsx'

const systemPages = [
  { key: 'users', title: 'Kullanıcılar', icon: UsersIcon, page: Users },
  { key: 'subscriptions', title: 'Abonelikler', icon: CreditCard, page: Subscriptions, feature: 'subscriptions' },
  { key: 'broadcast', title: 'Duyuru gönder', icon: Megaphone, page: Broadcast, feature: 'notifications' },
  { key: 'audit', title: 'İşlem geçmişi', icon: ScrollText, page: Audit },
  { key: 'system', title: 'Sistem durumu', icon: Activity, page: System },
  { key: 'settings', title: 'Uygulama ayarları', icon: SettingsIcon, page: Settings },
  { key: 'security', title: 'Hesap güvenliğim', icon: ShieldCheck, page: Security },
]

const route = () => window.location.hash.replace(/^#\/?/, '') || 'dashboard'

export default function App() {
  const [user, setUser] = useState(undefined) // undefined: oturum kontrol ediliyor
  const [features, setFeatures] = useState({})
  const [current, setCurrent] = useState(route)
  const [open, setOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.setProperty('--accent', theme === 'dark' ? app.accentDark : app.accent)
    root.style.setProperty('--on-accent', theme === 'dark' ? '#10231e' : '#fff')
    root.style.setProperty('--radius', `${app.radius}px`)
    localStorage.setItem('theme', theme)
  }, [theme])

  const enter = useCallback(async () => {
    const me = await api.get('/account')
    if (!me.roles.includes('Admin')) { await api.post('/auth/logout'); setToken(null); throw new Error('Bu panele yalnızca yöneticiler girebilir.') }
    setFeatures((await api.get('/app/config')).features)
    setUser(me)
  }, [])

  useEffect(() => {
    setSignedOutHandler(() => setUser(null))
    const onHash = () => { setCurrent(route()); setOpen(false) }
    window.addEventListener('hashchange', onHash)
    refresh().then((ok) => (ok ? enter() : setUser(null))).catch(() => setUser(null))
    return () => window.removeEventListener('hashchange', onHash)
  }, [enter])

  useEffect(() => { document.title = app.name }, [])

  if (user === undefined) return <p className="empty">Yükleniyor…</p>
  if (!user) return <Login onSignedIn={enter} />

  const signOut = async () => { try { await api.post('/auth/logout') } finally { setToken(null); setUser(null) } }
  const visible = systemPages.filter((p) => !p.feature || features[p.feature]?.enabled)
  const module = modules.find((m) => m.key === current)
  const Page = visible.find((p) => p.key === current)?.page
  const link = (item) => {
    const Icon = item.icon
    return <a key={item.key} href={`#/${item.key}`} aria-current={current === item.key ? 'page' : undefined}><Icon size={18} />{item.title}</a>
  }

  return (
    <ToastProvider>
      <div className="menu"><button className="btn icon" aria-label="Menü" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={18} /></button>{app.name}</div>
      <div className="shell">
        <aside className="side" data-open={open}>
          <div className="brand">{app.name}</div>
          <nav aria-label="Ana menü">
            {link({ key: 'dashboard', title: 'Genel bakış', icon: LayoutDashboard })}
            <p>İçerik</p>{modules.map(link)}
            <p>Yönetim</p>{visible.map(link)}
          </nav>
          <footer>
            <div><strong>{user.firstName} {user.lastName}</strong><div className="muted small">{user.email}</div></div>
            <div className="actions">
              <button className="btn icon" aria-label={theme === 'dark' ? 'Açık tema' : 'Koyu tema'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button>
              <button className="btn" onClick={signOut}><LogOut size={16} />Çıkış yap</button>
            </div>
          </footer>
        </aside>
        <main onClick={() => open && setOpen(false)}>
          {module ? <ModulePage key={module.key} module={module} /> : Page ? <Page /> : <Dashboard features={features} />}
        </main>
      </div>
    </ToastProvider>
  )
}
