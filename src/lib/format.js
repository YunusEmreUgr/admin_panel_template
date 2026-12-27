export const query = (params) => {
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.set(k, v)
  return q.toString()
}

/** Tablo programlarinin formul olarak calistirabilecegi hucreleri etkisizlestirir. */
export const csvCell = (value) => {
  let text = value === null || value === undefined ? '' : String(value)
  if (typeof value !== 'number' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",;\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}
export const toCsv = (headers, rows) => '\ufeff' + [headers, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n')

/** Yalnizca http(s) ve uygulamanin yukledigi dosyalar baglanti veya gorsel olarak acilir. */
export const safeUrl = (url) => (typeof url === 'string' && /^(https?:\/\/|\/uploads\/)/i.test(url) ? url : null)

export const emptyForm = (fields) => Object.fromEntries(fields.map((f) => [f.name, f.default ?? (f.type === 'bool' ? false : '')]))

/** Form degerlerini API'nin bekledigi turlere cevirir. */
export const toPayload = (fields, form) => Object.fromEntries(fields.map((f) => {
  const v = form[f.name]
  if (f.type === 'bool') return [f.name, Boolean(v)]
  if (v === '' || v === null || v === undefined) return [f.name, null]
  return [f.name, ['number', 'money', 'relation'].includes(f.type) ? Number(v) : v]
}))
