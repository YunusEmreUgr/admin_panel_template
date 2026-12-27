import { useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../lib/api.js'
import { query } from '../lib/format.js'
import { Alert, Badge, Confirm, DataTable, date, Dialog, Field, Head, useDebounced, useLoad, useToast } from '../ui.jsx'
import { roleLabel, roles } from './labels.js'

export default function Users() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const term = useDebounced(search)
  const list = useLoad(() => api.get(`/admin/users?${query({ search: term, page, filter: role && 'role', value: role })}`), [term, role, page])
  const columns = [
    { key: 'name', label: 'Kullanıcı', render: (u) => <><strong>{u.firstName} {u.lastName}</strong><div className="muted small">{u.email}</div></> },
    { key: 'roles', label: 'Roller', render: (u) => u.roles.map(roleLabel).join(', ') || '-' },
    { key: 'active', label: 'Durum', render: (u) => (u.active ? <Badge tone="ok">Etkin</Badge> : <Badge tone="bad">Engelli</Badge>) },
    { key: 'emailConfirmed', label: 'E-posta', render: (u) => (u.emailConfirmed ? 'Doğrulandı' : <Badge tone="warn">Doğrulanmadı</Badge>) },
    { key: 'lastLoginAt', label: 'Son giriş', render: (u) => date(u.lastLoginAt) },
    { key: 'createdAt', label: 'Kayıt', render: (u) => date(u.createdAt, false) },
  ]
  return (
    <>
      <Head title="Kullanıcılar" />
      <div className="panel">
        <div className="tools">
          <div className="search"><Search size={16} /><input type="search" aria-label="Kullanıcı ara" placeholder="Ad veya e-posta ara" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /></div>
          <select aria-label="Rol" value={role} onChange={(e) => { setRole(e.target.value); setPage(1) }}><option value="">Rol: tümü</option>{roles.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <DataTable columns={columns} page={list.data} loading={list.loading} error={list.error} rowKey="userId" onPage={setPage} empty="Eşleşen kullanıcı yok." actions={(u) => <button className="btn" onClick={() => setSelected(u)}>Yönet</button>} />
      </div>
      {selected && <UserDialog user={selected} onClose={() => setSelected(null)} onChanged={() => { setSelected(null); list.reload() }} />}
    </>
  )
}

function UserDialog({ user, onClose, onChanged }) {
  const toast = useToast()
  const [picked, setPicked] = useState(user.roles)
  const [days, setDays] = useState('30')
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)
  const run = async (work, text) => { try { await work(); toast(text); onChanged() } catch (e) { setError(e.message); throw e } }
  const url = `/admin/users/${user.userId}`
  const changed = [...picked].sort().join() !== [...user.roles].sort().join()

  if (confirm) return <Confirm {...confirm} onClose={() => setConfirm(null)} />
  return (
    <Dialog kind="drawer" title={`${user.firstName} ${user.lastName}`} onClose={onClose}>
      <div className="stack">
        <p className="muted">{user.email}</p>
        <Alert>{error}</Alert>
        <section className="form">
          <h2>Roller</h2>
          {roles.map(([key, label]) => <label key={key} className="check"><input type="checkbox" checked={picked.includes(key)} onChange={(e) => setPicked(e.target.checked ? [...picked, key] : picked.filter((r) => r !== key))} />{label}</label>)}
          <p className="muted small">Rol değişince kullanıcının açık oturumları kapanır.</p>
          <button className="btn primary" disabled={!changed} onClick={() => run(() => api.put(`${url}/roles`, { roles: picked }), 'Roller güncellendi').catch(() => {})}>Rolleri kaydet</button>
        </section>
        <section className="form">
          <h2>Premium</h2>
          <Field label="Süre (gün)" help="0 yazarsanız premium kaldırılır."><input type="number" min="0" max="3650" value={days} onChange={(e) => setDays(e.target.value)} /></Field>
          <button className="btn" onClick={() => run(() => api.post(`${url}/subscription`, { days: Number(days) }), 'Premium güncellendi').catch(() => {})}>Uygula</button>
        </section>
        <section className="form">
          <h2>Hesap</h2>
          {user.twoFactorEnabled && <button className="btn" onClick={() => setConfirm({ title: 'İki adımlı doğrulama sıfırlansın mı?', text: 'Kullanıcı yeniden kurana kadar yalnızca şifreyle giriş yapar.', action: 'Sıfırla', onConfirm: () => run(() => api.post(`${url}/reset-two-factor`), 'Sıfırlandı') })}>İki adımlı doğrulamayı sıfırla</button>}
          {user.active
            ? <button className="btn danger" onClick={() => setConfirm({ title: 'Kullanıcı engellensin mi?', text: `${user.email} hemen çıkış yapar ve giriş yapamaz.`, action: 'Engelle', onConfirm: () => run(() => api.put(`${url}/status`, { active: false }), 'Kullanıcı engellendi') })}>Kullanıcıyı engelle</button>
            : <button className="btn" onClick={() => run(() => api.put(`${url}/status`, { active: true }), 'Engel kaldırıldı').catch(() => {})}>Engeli kaldır</button>}
        </section>
      </div>
    </Dialog>
  )
}
