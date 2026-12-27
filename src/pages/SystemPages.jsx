import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../lib/api.js'
import { query } from '../lib/format.js'
import { Alert, Badge, DataTable, date, Field, Head, useDebounced, useLoad, useToast } from '../ui.jsx'
import { actionLabel, roles } from './labels.js'

export function Subscriptions() {
  const [page, setPage] = useState(1)
  const list = useLoad(() => api.get(`/admin/subscriptions?${query({ page })}`), [page])
  const stores = { apple: 'App Store', google: 'Google Play', manual: 'Elle tanımlandı' }
  return (
    <>
      <Head title="Abonelikler" />
      <div className="panel"><DataTable page={list.data} loading={list.loading} error={list.error} rowKey="id" onPage={setPage} empty="Henüz abonelik yok. Kullanıcılar sayfasından elle premium tanımlayabilirsiniz." columns={[
        { key: 'userEmail', label: 'Kullanıcı' },
        { key: 'store', label: 'Kaynak', render: (s) => stores[s.store] ?? s.store },
        { key: 'productId', label: 'Ürün', render: (s) => (s.store === 'manual' ? '-' : s.productId) },
        { key: 'isActive', label: 'Durum', render: (s) => (s.isActive ? <Badge tone="ok">Etkin</Badge> : <Badge>Bitti</Badge>) },
        { key: 'startedAt', label: 'Başlangıç', render: (s) => date(s.startedAt, false) },
        { key: 'expiresAt', label: 'Bitiş', render: (s) => date(s.expiresAt, false) },
      ]} /></div>
    </>
  )
}

export function Audit() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const term = useDebounced(search)
  const list = useLoad(() => api.get(`/admin/audit?${query({ page, search: term })}`), [page, term])
  return (
    <>
      <Head title="İşlem geçmişi" />
      <div className="panel">
        <div className="tools"><div className="search"><Search size={16} /><input type="search" aria-label="Ara" placeholder="İşlem kodu veya hedef ara (örn. admin.roles)" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /></div></div>
        <DataTable page={list.data} loading={list.loading} error={list.error} rowKey="id" onPage={setPage} columns={[
          { key: 'createdAt', label: 'Zaman', render: (a) => date(a.createdAt) },
          { key: 'action', label: 'İşlem', render: (a) => actionLabel(a.action) },
          { key: 'userEmail', label: 'Yapan', render: (a) => a.userEmail ?? '-' },
          { key: 'target', label: 'Hedef', render: (a) => <>{a.target ?? '-'}{a.detail && <div className="muted small">{a.detail}</div>}</> },
          { key: 'ipAddress', label: 'IP adresi' },
        ]} />
      </div>
    </>
  )
}

export function System() {
  const { data, error } = useLoad(() => api.get('/admin/system'), [])
  return (
    <>
      <Head title="Sistem durumu" />
      <div className="stack">
        <p className="muted">Eksik ayarları sunucudaki appsettings.Local.json dosyasına veya ortam değişkenlerine yazıp uygulamayı yeniden başlatın.</p>
        <Alert>{error}</Alert>
        <div className="panel rows">
          {data?.map((f) => (
            <div key={f.id}>
              <span><strong>{f.name}</strong>{f.enabled && !f.configured && <div className="small muted">Eksik: {f.missingKeys.map((k, i) => <span key={k}>{i > 0 && ', '}<code>{k}</code></span>)}</div>}</span>
              {!f.enabled ? <Badge>Kapalı</Badge> : f.configured ? <Badge tone="ok">Çalışıyor</Badge> : <Badge tone="warn">Ayar eksik</Badge>}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

export function Broadcast() {
  const toast = useToast()
  const blank = { title: '', body: '', role: '' }
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const send = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try { const r = await api.post('/admin/broadcast', { ...form, role: form.role || null }); toast(`${r.sent} kişiye gönderildi`); setForm(blank) } catch (err) { setError(err.message) }
    setBusy(false)
  }
  return (
    <>
      <Head title="Duyuru gönder" />
      <form className="panel pad form" style={{ maxWidth: 620 }} onSubmit={send}>
        <Field label="Başlık"><input value={form.title} onChange={set('title')} maxLength={150} required /></Field>
        <Field label="Mesaj"><textarea value={form.body} onChange={set('body')} maxLength={1000} required /></Field>
        <Field label="Alıcılar"><select value={form.role} onChange={set('role')}><option value="">Tüm kullanıcılar</option>{roles.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Alert>{error}</Alert>
        <div><button className="btn primary" disabled={busy}>Gönder</button></div>
      </form>
    </>
  )
}

export function Settings() {
  const toast = useToast()
  const { data, error: loadError } = useLoad(() => api.get('/admin/settings'), [])
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { if (data) setForm({ maintenance: data.maintenance, maintenanceMessage: data.maintenanceMessage ?? '', minVersion: data.minVersion ?? '', supportEmail: data.supportEmail ?? '' }) }, [data])
  const save = async (e) => { e.preventDefault(); setError(''); try { await api.put('/admin/settings', form); toast('Ayarlar kaydedildi') } catch (err) { setError(err.message) } }
  return (
    <>
      <Head title="Uygulama ayarları" />
      <Alert>{loadError}</Alert>
      {form && (
        <form className="panel pad form" style={{ maxWidth: 620 }} onSubmit={save}>
          <label className="check"><input type="checkbox" checked={form.maintenance} onChange={(e) => setForm({ ...form, maintenance: e.target.checked })} />Bakım modu</label>
          {form.maintenance && <Alert tone="warn">Kaydedince yöneticiler dışında kimse uygulamayı kullanamaz.</Alert>}
          <Field label="Bakım mesajı"><textarea value={form.maintenanceMessage} onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })} maxLength={500} /></Field>
          <Field label="En düşük uygulama sürümü" help="Daha eski sürüm kullananlardan güncelleme istenir. Örn. 1.2.0"><input value={form.minVersion} onChange={(e) => setForm({ ...form, minVersion: e.target.value })} /></Field>
          <Field label="Destek e-postası"><input type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} /></Field>
          <Alert>{error}</Alert>
          <div><button className="btn primary">Kaydet</button></div>
        </form>
      )}
    </>
  )
}
