/**
 * API istemcisi. Erisim jetonu yalnizca bellekte, yenileme anahtari HttpOnly cerezde durur;
 * sayfaya sizan bir betik ikisini de depodan okuyamaz.
 */
const BASE = '/api/v1'
let accessToken = null
let refreshing = null
let onSignedOut = () => {}

export class ApiError extends Error {
  constructor(status, body) {
    const details = body?.error?.details ? Object.values(body.error.details).flat() : []
    super(details[0] || body?.error?.message || (status ? 'İşlem tamamlanamadı.' : 'Sunucuya ulaşılamıyor.'))
    this.status = status
    this.code = body?.error?.code
    this.fields = body?.error?.details || {}
  }
}

export const setToken = (token) => { accessToken = token }
export const setSignedOutHandler = (fn) => { onSignedOut = fn }

async function send(method, path, body) {
  const headers = { 'X-Client': 'web', 'Accept-Language': 'tr-TR' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  const isForm = body instanceof FormData
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json'
  try {
    return await fetch(BASE + path, { method, headers, credentials: 'same-origin', body: body === undefined ? undefined : isForm ? body : JSON.stringify(body) })
  } catch {
    throw new ApiError(0)
  }
}

/** Ayni anda gelen istekler tek yenilemeyi bekler. */
export function refresh() {
  refreshing ??= (async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await send('POST', '/auth/refresh', {})
      if (response.ok) { accessToken = (await response.json()).data.accessToken; return true }
      if (response.status !== 409) break
      await new Promise((r) => setTimeout(r, 400)) // Baska sekme yeniledi; cerez guncellendi
    }
    accessToken = null
    return false
  })().finally(() => { refreshing = null })
  return refreshing
}

async function request(method, path, body) {
  let response = await send(method, path, body)
  if (response.status === 401 && accessToken) {
    if (await refresh()) response = await send(method, path, body)
    else onSignedOut()
  }
  const text = await response.text()
  let json = null
  try { json = text ? JSON.parse(text) : null } catch { /* JSON olmayan yanit */ }
  if (!response.ok) throw new ApiError(response.status, json)
  return json?.data
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  delete: (path) => request('DELETE', path),
  upload: (file) => { const form = new FormData(); form.append('file', file); return request('POST', '/files', form) },
}
