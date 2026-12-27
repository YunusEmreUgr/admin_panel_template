import { modules } from '../app.config.js'
import { api } from '../lib/api.js'
import { Alert, date, day, Head, useLoad } from '../ui.jsx'
import { actionLabel } from './labels.js'

export default function Dashboard({ features }) {
  const { data, error } = useLoad(() => api.get('/admin/dashboard'), [])
  const missing = Object.values(features).filter((f) => f.enabled && !f.configured).length
  if (!data) return <><Head title="Genel bakış" /><Alert>{error}</Alert></>
  const max = Math.max(1, ...data.signups.map((d) => d.count))
  const total = data.signups.reduce((s, d) => s + d.count, 0)
  return (
    <>
      <Head title="Genel bakış" />
      <div className="stack">
        {missing > 0 && <Alert tone="warn">{missing} özellik açık ama ayarı eksik olduğu için çalışmıyor. <a href="#/system" style={{ color: 'inherit' }}>Eksikleri gör</a></Alert>}
        <div className="panel figures">
          <div><b>{data.totalUsers}</b>kullanıcı</div>
          <div><b>{data.newUsers7Days}</b>yeni kayıt, 7 gün</div>
          <div><b>{data.activeUsers7Days}</b>giriş yapan, 7 gün</div>
          {features.subscriptions?.enabled && <div><b>{data.activeSubscriptions}</b>etkin abonelik</div>}
        </div>
        <div className="panel pad">
          <h2>Son 30 günde {total} kayıt</h2>
          <div className="chart" role="img" aria-label={`Son 30 günde ${total} yeni kayıt`}>
            {data.signups.map((d) => <i key={d.day} title={`${day(d.day)}: ${d.count}`} data-zero={d.count === 0 || undefined} style={{ height: `${(d.count / max) * 100}%` }} />)}
          </div>
          <div className="axis muted small"><span>{day(data.signups[0].day)}</span><span>{day(data.signups.at(-1).day)}</span></div>
        </div>
        <div className="cols">
          <section className="panel"><div className="pad"><h2>İçerik</h2></div>
            <div className="rows">{data.entities.map((e) => { const m = modules.find((x) => x.key === e.key); return m && <a key={e.key} href={`#/${e.key}`} style={{ color: 'inherit', textDecoration: 'none' }}><span>{m.title}</span><strong>{e.count}</strong></a> })}</div>
          </section>
          <section className="panel"><div className="pad"><h2>Son işlemler</h2></div>
            <div className="rows">{data.recentActivity.map((a) => <div key={a.id}><span>{actionLabel(a.action)}<br /><span className="muted small">{a.userEmail ?? 'Bilinmeyen'}</span></span><span className="muted small">{date(a.createdAt)}</span></div>)}</div>
          </section>
        </div>
      </div>
    </>
  )
}
