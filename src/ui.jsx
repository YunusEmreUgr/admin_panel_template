import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { app } from './app.config.js'

const ToastContext = createContext(() => {})
export const useToast = () => useContext(ToastContext)
export function ToastProvider({ children }) {
  const [text, setText] = useState('')
  useEffect(() => { if (text) { const t = setTimeout(() => setText(''), 3500); return () => clearTimeout(t) } }, [text])
  return <ToastContext value={setText}>{children}{text && <div className="toast" role="status">{text}</div>}</ToastContext>
}

/** Veri yukler; eski istegin gec gelen yaniti yenisini ezmez. */
export function useLoad(load, deps) {
  const [state, setState] = useState({ data: null, error: '', loading: true })
  const run = useRef(0)
  const reload = useCallback(async () => {
    const id = ++run.current
    setState((s) => ({ ...s, loading: true, error: '' }))
    try {
      const data = await load()
      if (id === run.current) setState({ data, error: '', loading: false })
    } catch (e) {
      if (id === run.current) setState((s) => ({ ...s, error: e.message, loading: false }))
    }
  }, deps) // eslint-disable-line
  useEffect(() => { reload(); return () => { run.current++ } }, [reload])
  return { ...state, reload }
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t) }, [value, ms])
  return v
}

export const date = (v, time = true) => (v ? new Date(v).toLocaleString(app.locale, time ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '-')
export const day = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString(app.locale, { dateStyle: 'medium' }) : '-')
export const money = (v) => new Intl.NumberFormat(app.locale, { style: 'currency', currency: app.currency }).format(v ?? 0)

export function Head({ title, children }) { return <div className="head"><h1>{title}</h1><div className="actions">{children}</div></div> }
export function Badge({ tone = '', children }) { return <span className={`badge ${tone}`}>{children}</span> }
export function Alert({ tone = '', children }) { return children ? <div className={`alert ${tone}`} role={tone ? 'status' : 'alert'}>{children}</div> : null }

export function Field({ label, error, help, children }) {
  return <label className="field"><span>{label}</span>{children}{error ? <small className="err">{error}</small> : help ? <small>{help}</small> : null}</label>
}

export function Dialog({ title, onClose, kind = 'box', children, footer, onSubmit }) {
  const ref = useRef(null)
  useEffect(() => { const d = ref.current; d.showModal(); return () => d.close() }, [])
  const Body = onSubmit ? 'form' : 'div'
  return (
    <dialog ref={ref} className={kind} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <Body className="dlg" noValidate={onSubmit ? true : undefined} onSubmit={onSubmit && ((e) => { e.preventDefault(); onSubmit() })}>
        <header><h2>{title}</h2><button type="button" className="btn icon plain" onClick={onClose} aria-label="Kapat"><X size={18} /></button></header>
        <div className="body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </Body>
    </dialog>
  )
}

export function Confirm({ title, text, action, danger = true, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async () => { setBusy(true); try { await onConfirm(); onClose() } catch (e) { setError(e.message); setBusy(false) } }
  return (
    <Dialog title={title} onClose={onClose} footer={<><button type="button" className="btn" onClick={onClose}>Vazgeç</button><button type="button" className={`btn ${danger ? 'danger' : 'primary'}`} disabled={busy} onClick={run}>{action}</button></>}>
      <div className="stack"><p>{text}</p><Alert>{error}</Alert></div>
    </Dialog>
  )
}

/** columns: [{ key, label, render, num, sort }] */
export function DataTable({ columns, page, loading, error, onPage, empty = 'Kayıt yok.', rowKey, sort, onSort, actions }) {
  return (
    <>
      {error && <div className="pad"><Alert>{error}</Alert></div>}
      <div className="table" aria-busy={loading}>
        <table>
          <thead><tr>
            {columns.map((c) => (
              <th key={c.key} className={c.num ? 'num' : ''} aria-sort={sort?.key === c.key ? (sort.desc ? 'descending' : 'ascending') : undefined}>
                {c.sort ? <button onClick={() => onSort(c.key)}>{c.label}{sort?.key === c.key ? (sort.desc ? ' ↓' : ' ↑') : ''}</button> : c.label}
              </th>
            ))}
            {actions && <th><span className="sr">İşlemler</span></th>}
          </tr></thead>
          <tbody>
            {page?.items.map((row) => (
              <tr key={row[rowKey]}>
                {columns.map((c) => <td key={c.key} className={c.num ? 'num' : ''}>{c.render ? c.render(row) : row[c.key] ?? '-'}</td>)}
                {actions && <td className="end">{actions(row)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!error && page?.items.length === 0 && <p className="empty">{empty}</p>}
      {!page && loading && <p className="empty">Yükleniyor…</p>}
      {page && page.totalPages > 1 && (
        <div className="pager">
          <span className="muted">{page.totalCount} kayıt, sayfa {page.pageIndex} / {page.totalPages}</span>
          <div className="actions">
            <button className="btn icon" aria-label="Önceki sayfa" disabled={!page.hasPreviousPage} onClick={() => onPage(page.pageIndex - 1)}><ChevronLeft size={18} /></button>
            <button className="btn icon" aria-label="Sonraki sayfa" disabled={!page.hasNextPage} onClick={() => onPage(page.pageIndex + 1)}><ChevronRight size={18} /></button>
          </div>
        </div>
      )}
    </>
  )
}
