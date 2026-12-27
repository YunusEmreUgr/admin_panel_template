import test from 'node:test'
import assert from 'node:assert/strict'
import { csvCell, emptyForm, query, safeUrl, toPayload } from './format.js'

test('csv formul calistirmaz ve tirnaklari kacirir', () => {
  assert.equal(csvCell('=1+1'), "'=1+1")
  assert.equal(csvCell(-5), '-5')
  assert.equal(csvCell('a;"b"'), '"a;""b"""')
})
test('yalnizca guvenli baglantilar', () => {
  assert.equal(safeUrl('javascript:alert(1)'), null)
  assert.equal(safeUrl('/uploads/a.png'), '/uploads/a.png')
})
test('bos parametre gonderilmez', () => assert.equal(query({ a: '', b: 2, c: null }), 'b=2'))
test('form turleri', () => {
  const fields = [{ name: 'n', type: 'number' }, { name: 'b', type: 'bool' }, { name: 't', type: 'text' }]
  assert.deepEqual(emptyForm(fields), { n: '', b: false, t: '' })
  assert.deepEqual(toPayload(fields, { n: '3', b: true, t: '' }), { n: 3, b: true, t: null })
})
