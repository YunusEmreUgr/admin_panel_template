import { useState } from 'react'
import { app } from '../app.config.js'
import { api, setToken } from '../lib/api.js'
import { Alert, Field } from '../ui.jsx'

export default function Login({ onSignedIn }) {
  const [form, setForm] = useState({ email: '', password: '', code: '' })
  const [ticket, setTicket] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try {
      const result = ticket
        ? await api.post('/auth/mfa', { mfaToken: ticket, code: form.code.trim() })
        : await api.post('/auth/login', { email: form.email, password: form.password })
      if (result.nextStep === 'mfa') setTicket(result.mfaToken)
      else if (result.nextStep) setError('Önce uygulamadan e-posta adresinizi doğrulayın.')
      else { setToken(result.tokens.accessToken); await onSignedIn() }
    } catch (err) { setError(err.message) }
    setBusy(false)
  }

  return (
    <div className="login">
      <form className="panel form" onSubmit={submit}>
        <h1>{app.name}</h1>
        {ticket ? (
          <Field label="Doğrulama kodu" help="Doğrulama uygulamanızdaki 6 haneli kod veya bir kurtarma kodu."><input key="code" autoFocus autoComplete="one-time-code" value={form.code} onChange={set('code')} required /></Field>
        ) : (
          <>
            <Field label="E-posta"><input type="email" autoComplete="username" value={form.email} onChange={set('email')} required /></Field>
            <Field label="Şifre"><input type="password" autoComplete="current-password" value={form.password} onChange={set('password')} required /></Field>
          </>
        )}
        <Alert>{error}</Alert>
        <button className="btn primary" disabled={busy}>{ticket ? 'Doğrula' : 'Giriş yap'}</button>
        {ticket && <button type="button" className="btn plain" onClick={() => { setTicket(null); setError('') }}>Geri dön</button>}
      </form>
    </div>
  )
}
