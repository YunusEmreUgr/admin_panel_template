import { useMemo, useState } from 'react'
import qrcode from 'qrcode-generator'
import { api } from '../lib/api.js'
import { Alert, Badge, date, Field, Head, useLoad, useToast } from '../ui.jsx'

export default function Security() {
  const me = useLoad(() => api.get('/account'), [])
  return (
    <>
      <Head title="Hesap güvenliğim" />
      <div className="cols">
        {me.data && <TwoFactor enabled={me.data.twoFactorEnabled} reload={me.reload} />}
        <Password />
        <Sessions />
      </div>
    </>
  )
}

function TwoFactor({ enabled, reload }) {
  const [setup, setSetup] = useState(null)
  const [recovery, setRecovery] = useState(null)
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const qr = useMemo(() => { if (!setup) return ''; const q = qrcode(0, 'M'); q.addData(setup.uri); q.make(); return q.createSvgTag({ scalable: true, margin: 0 }) }, [setup])
  const run = (work) => async (e) => { e?.preventDefault(); setError(''); try { await work(); setCode('') } catch (err) { setError(err.message) } }
  const codeField = <Field label="Doğrulama kodu"><input autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} required /></Field>

  return (
    <section className="panel pad form">
      <h2>İki adımlı doğrulama {enabled ? <Badge tone="ok">Açık</Badge> : <Badge tone="warn">Kapalı</Badge>}</h2>
      {recovery ? (
        <>
          <Alert tone="warn">Bu kodları güvenli bir yere kaydedin. Telefonunuzu kaybederseniz giriş için gerekir ve bir daha gösterilmez.</Alert>
          <code>{recovery.map((c) => <div key={c}>{c}</div>)}</code>
          <div><button className="btn primary" onClick={() => { setRecovery(null); setSetup(null); reload() }}>Kaydettim</button></div>
        </>
      ) : enabled ? (
        <form className="form" onSubmit={run(async () => { await api.post('/account/two-factor/disable', { code }); reload() })}>{codeField}<div><button className="btn danger">Kapat</button></div></form>
      ) : setup ? (
        <form className="form" onSubmit={run(async () => setRecovery((await api.post('/account/two-factor/enable', { code })).recoveryCodes))}>
          <p>Kodu doğrulama uygulamanızla tarayın veya anahtarı elle girin.</p>
          <div className="qr" dangerouslySetInnerHTML={{ __html: qr }} />
          <code>{setup.secret}</code>
          {codeField}
          <div><button className="btn primary">Aç</button></div>
        </form>
      ) : (
        <><p>Yönetici hesapları için açmanızı öneririz.</p><div><button className="btn primary" onClick={run(async () => setSetup(await api.post('/account/two-factor/begin')))}>Kuruluma başla</button></div></>
      )}
      <Alert>{error}</Alert>
    </section>
  )
}

function Password() {
  const toast = useToast()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' })
  const [error, setError] = useState('')
  const save = async (e) => {
    e.preventDefault(); setError('')
    try { await api.post('/account/password', form); setForm({ currentPassword: '', newPassword: '' }); toast('Şifre değiştirildi, diğer oturumlar kapatıldı') } catch (err) { setError(err.message) }
  }
  return (
    <form className="panel pad form" onSubmit={save}>
      <h2>Şifre değiştir</h2>
      <Field label="Mevcut şifre"><input type="password" autoComplete="current-password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required /></Field>
      <Field label="Yeni şifre" help="En az 8 karakter, harf ve rakam."><input type="password" autoComplete="new-password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required /></Field>
      <Alert>{error}</Alert>
      <div><button className="btn primary">Değiştir</button></div>
    </form>
  )
}

function Sessions() {
  const toast = useToast()
  const { data, error, reload } = useLoad(() => api.get('/account/sessions'), [])
  const close = async (path) => { try { await api.delete(path); reload() } catch (e) { toast(e.message) } }
  return (
    <section className="panel">
      <div className="pad"><h2>Açık oturumlar</h2></div>
      <Alert>{error}</Alert>
      <div className="rows">
        {data?.map((s) => (
          <div key={s.sessionId}>
            <span><span style={{ overflowWrap: 'anywhere' }}>{s.deviceName}</span><div className="muted small">{s.ipAddress}, {date(s.lastUsedAt)}</div></span>
            {s.current ? <Badge tone="ok">Bu cihaz</Badge> : <button className="btn" onClick={() => close(`/account/sessions/${s.sessionId}`)}>Kapat</button>}
          </div>
        ))}
        {data?.length > 1 && <div><button className="btn danger" onClick={() => close('/account/sessions')}>Diğer oturumların hepsini kapat</button></div>}
      </div>
    </section>
  )
}
