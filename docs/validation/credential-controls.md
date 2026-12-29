# Synthetic credential controls

Run only the self-contained example with Node in module mode. No credential input is required or supported.

```js
// Offline control only. No environment, files, network or external input.
import assert from 'node:assert/strict'
const sample = 'TIBU synthetic /+?=%"\\ example'
function screen(rows, required, marker) {
  const forms = [marker, encodeURIComponent(marker), JSON.stringify(marker).slice(1,-1),
    Buffer.from(marker).toString('base64'), Buffer.from(marker).toString('base64url')]
  const seen = new Set()
  let matches = 0, incomplete = false
  for (const {source, text, complete} of rows) {
    seen.add(source)
    if (!complete || typeof text !== 'string') { incomplete = true; continue }
    if (forms.some(form => text.includes(form))) matches++
  }
  return incomplete || required.some(k=>!seen.has(k)) ? 'incomplete' : matches ? 'match' : 'clear'
}
const row = text => ({source:'mock',text,complete:true})
for (const positive of [sample,encodeURIComponent(sample),JSON.stringify(sample),Buffer.from(sample).toString('base64'),Buffer.from(sample).toString('base64url')])
  assert.equal(screen([row('prefix '+positive+' end')],['mock'],sample),'match')
assert.equal(screen([row('unrelated')],['mock'],sample),'clear')
assert.equal(screen([row('unrelated')],['mock','missing'],sample),'incomplete')
assert.equal(screen([{...row('truncated'),complete:false}],['mock'],sample),'incomplete')
process.stdout.write('PASS synthetic controls: five representations, negative, missing and truncated.\n')
```
