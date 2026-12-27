import { useEffect, useState } from 'react'
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { modules } from '../app.config.js'
import { api } from '../lib/api.js'
import { emptyForm, query, safeUrl, toCsv, toPayload } from '../lib/format.js'
import { Alert, Badge, Confirm, DataTable, day, Dialog, Field, Head, money, useDebounced, useLoad, useToast } from '../ui.jsx'

/** Iliski alanlarinin seceneklerini yukler: { alanAdi: [{ value, label }] } */
function useRelations(module) {
  const [options, setOptions] = useState({})
  useEffect(() => {
    let live = true
    for (const field of module.fields.filter((f) => f.type === 'relation')) {
      const target = modules.find((m) => m.key === field.to)
      api.get(`/${field.to}?${query({ pageSize: 100, sort: target.label, desc: false })}`)
        .then((p) => live && setOptions((o) => ({ ...o, [field.name]: p.items.map((x) => ({ value: x.id, label: x[target.label] })) }))).catch(() => {})
    }
    return () => { live = false }
  }, [module])
  return options
}

function cell(field, row, relations) {
  const v = row[field.name]
  switch (field.type) {
    case 'bool': return v ? <Badge tone="ok">Evet</Badge> : <Badge>Hayır</Badge>
    case 'money': return money(v)
    case 'date': return day(v)
    case 'number': return field.warnBelow !== undefined && v < field.warnBelow ? <Badge tone={v === 0 ? 'bad' : 'warn'}>{v}</Badge> : v ?? '-'
    case 'select': return field.options.find((o) => o.value === v)?.label ?? v ?? '-'
    case 'relation': return relations[field.name]?.find((o) => o.value === v)?.label ?? `#${v}`
    case 'image': return safeUrl(v) ? <img className="thumb" src={safeUrl(v)} alt="" loading="lazy" /> : <span className="thumb" />
    case 'url': return safeUrl(v) ? <a href={safeUrl(v)} target="_blank" rel="noreferrer noopener">{v}</a> : '-'
    default: return v || '-'
  }
}

export default function ModulePage({ module }) {
  const toast = useToast()
  const relations = useRelations(module)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState({ key: '', value: '' })
  const [sort, setSort] = useState({ key: '', desc: true })
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const term = useDebounced(search)
  const params = { search: term, sort: sort.key, desc: sort.desc, filter: filter.value && filter.key, value: filter.value }
  const list = useLoad(() => api.get(`/${module.key}?${query({ ...params, page })}`), [module.key, term, sort.key, sort.desc, filter.key, filter.value, page])
  const columns = module.fields.filter((f) => f.list).map((f) => ({ key: f.name, label: f.label, sort: f.sort, num: ['money', 'number'].includes(f.type), render: (row) => cell(f, row, relations) }))
  const filters = module.fields.filter((f) => f.filter)

  const exportCsv = async () => {
    try {
      const rows = []
      for (let p = 1; ; p++) {
        const result = await api.get(`/${module.key}?${query({ ...params, page: p, pageSize: 100 })}`)
        rows.push(...result.items)
        if (!result.hasNextPage) break
      }
      const text = (f, r) => (f.type === 'relation' ? relations[f.name]?.find((o) => o.value === r[f.name])?.label ?? r[f.name] : f.type === 'bool' ? (r[f.name] ? 'Evet' : 'Hayır') : r[f.name])
      const url = URL.createObjectURL(new Blob([toCsv(module.fields.map((f) => f.label), rows.map((r) => module.fields.map((f) => text(f, r))))], { type: 'text/csv' }))
      Object.assign(document.createElement('a'), { href: url, download: `${module.key}.csv` }).click()
      URL.revokeObjectURL(url)
    } catch (e) { toast(e.message) }
  }

  return (
    <>
      <Head title={module.title}>
        <button className="btn" onClick={exportCsv}><Download size={16} />CSV indir</button>
        <button className="btn primary" onClick={() => setEditing({})}><Plus size={16} />{module.singular} ekle</button>
      </Head>
      <div className="panel">
        <div className="tools">
          {module.search && <div className="search"><Search size={16} /><input type="search" aria-label="Ara" placeholder="Ara" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} /></div>}
          {filters.map((f) => (
            <select key={f.name} aria-label={f.label} value={filter.key === f.name ? filter.value : ''} onChange={(e) => { setFilter({ key: f.name, value: e.target.value }); setPage(1) }}>
              <option value="">{f.label}: tümü</option>
              {(f.options ?? relations[f.name] ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ))}
        </div>
        <DataTable columns={columns} page={list.data} loading={list.loading} error={list.error} rowKey="id" onPage={setPage} sort={sort}
          onSort={(key) => { setSort({ key, desc: sort.key === key ? !sort.desc : false }); setPage(1) }}
          empty={term || filter.value ? 'Aramanızla eşleşen kayıt yok.' : `Henüz ${module.singular.toLocaleLowerCase('tr')} eklenmedi.`}
          actions={(row) => <>
            <button className="btn icon plain" aria-label="Düzenle" onClick={() => setEditing(row)}><Pencil size={16} /></button>
            <button className="btn icon plain danger" aria-label="Sil" onClick={() => setDeleting(row)}><Trash2 size={16} /></button>
          </>} />
      </div>
      {editing && <RecordForm module={module} record={editing} relations={relations} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); toast('Kaydedildi') }} />}
      {deleting && <Confirm title={`${module.singular} silinsin mi?`} text={`"${deleting[module.label]}" listeden kaldırılacak.`} action="Sil" onClose={() => setDeleting(null)}
        onConfirm={async () => { await api.delete(`/${module.key}/${deleting.id}`); if (list.data.items.length === 1 && page > 1) setPage(page - 1); else list.reload(); toast('Silindi') }} />}
    </>
  )
}

function RecordForm({ module, record, relations, onClose, onSaved }) {
  const isNew = record.id === undefined
  const [form, setForm] = useState(() => (isNew ? emptyForm(module.fields) : Object.fromEntries(module.fields.map((f) => [f.name, record[f.name] ?? (f.type === 'bool' ? false : '')]))))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }))

  const save = async () => {
    const missing = Object.fromEntries(module.fields.filter((f) => f.required && f.type !== 'bool' && String(form[f.name]).trim() === '').map((f) => [f.name, 'Bu alan gerekli.']))
    setErrors(missing); setError('')
    if (Object.keys(missing).length) return
    setBusy(true)
    try {
      const body = toPayload(module.fields, form)
      if (isNew) await api.post(`/${module.key}`, body); else await api.put(`/${module.key}/${record.id}`, body)
      onSaved()
    } catch (e) {
      const byField = Object.fromEntries(Object.entries(e.fields ?? {}).map(([k, v]) => [k[0].toLowerCase() + k.slice(1), v[0]]))
      setErrors(byField)
      if (!Object.keys(byField).length) setError(e.message)
      setBusy(false)
    }
  }
  const upload = async (name, file) => {
    if (!file) return
    setBusy(true); setError('')
    try { set(name, (await api.upload(file)).url) } catch (e) { setError(e.message) }
    setBusy(false)
  }

  const input = (f) => {
    const common = { value: form[f.name], onChange: (e) => set(f.name, e.target.value), 'aria-invalid': Boolean(errors[f.name]) }
    switch (f.type) {
      case 'textarea': return <textarea {...common} maxLength={f.max} />
      case 'number': case 'money': return <input {...common} type="number" min={f.min} step={f.type === 'money' ? '0.01' : '1'} />
      case 'date': return <input {...common} type="date" />
      case 'url': return <input {...common} type="url" maxLength={500} />
      case 'select': case 'relation': return <select {...common}><option value="">Seçin</option>{(f.options ?? relations[f.name] ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      case 'image': return <>{safeUrl(form[f.name]) && <img className="thumb" style={{ width: 120, height: 120 }} src={safeUrl(form[f.name])} alt="" />}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => upload(f.name, e.target.files[0])} /></>
      default: return <input {...common} maxLength={f.max} />
    }
  }

  return (
    <Dialog kind="drawer" title={isNew ? `${module.singular} ekle` : `${module.singular} düzenle`} onClose={onClose} onSubmit={save}
      footer={<><button type="button" className="btn" onClick={onClose}>Vazgeç</button><button className="btn primary" disabled={busy}>Kaydet</button></>}>
      <div className="form">
        {module.fields.map((f) => (f.type === 'bool'
          ? <label key={f.name} className="check"><input type="checkbox" checked={form[f.name]} onChange={(e) => set(f.name, e.target.checked)} />{f.label}</label>
          : <Field key={f.name} label={f.required ? f.label : `${f.label} (isteğe bağlı)`} error={errors[f.name]}>{input(f)}</Field>))}
        <Alert>{error}</Alert>
      </div>
    </Dialog>
  )
}
