// DOM-stubbed smoke test for sunflower.js: verifies module evaluation,
// dpr bitmap sizing, and the control wiring / animation logic.
// Run from the repo root: node test/smoke.mjs
import assert from 'node:assert/strict'

const listeners = new Map()
function makeEl (id, extra = {}) {
  const el = { id, hidden: false, value: '', ...extra }
  el.addEventListener = (type, fn) => {
    const key = `${id}:${type}`
    if (!listeners.has(key)) listeners.set(key, [])
    listeners.get(key).push(fn)
  }
  el.dispatch = (type, event = { target: el }) => {
    for (const fn of listeners.get(`${id}:${type}`) || []) fn(event)
  }
  return el
}

let now = 0
let pendingFrame = null
let frameID = 0

const ctx = new Proxy({}, {
  get (target, prop) { return prop in target ? target[prop] : () => {} },
  set (target, prop, value) { target[prop] = value; return true }
})

const els = {
  controlStep: makeEl('controlStep', { value: '0.3819660113' }), // matches sunflower.html
  controlPause: makeEl('controlPause'),
  controlStart: makeEl('controlStart'),
  controlBegin: makeEl('controlBegin'),
  controlEnd: makeEl('controlEnd'),
  'sunflower-canvas': makeEl('sunflower-canvas', { width: 580, height: 580, getContext: () => ctx })
}

globalThis.document = { getElementById: id => els[id] }
globalThis.window = {
  devicePixelRatio: 2,
  addEventListener: () => {},
  performance: { now: () => now },
  requestAnimationFrame: fn => { pendingFrame = fn; return ++frameID },
  cancelAnimationFrame: () => { pendingFrame = null },
  matchMedia: () => ({ addEventListener: () => {}, removeEventListener: () => {} })
}

// Module evaluates cleanly (no TDZ error from class ordering) and sizes the
// bitmap to logical size × devicePixelRatio
await import('../sunflower.js')
assert.equal(els['sunflower-canvas'].width, 1160, 'bitmap = logical × dpr')
assert.equal(els.controlPause.hidden, true, 'pause hidden on load')
assert.equal(els.controlStart.hidden, false, 'start visible on load')

// Clicking start when the animation is at the end must reset to 0
els.controlStep.value = '1'
els.controlStart.dispatch('click')
assert.equal(Number(els.controlStep.value), 0, 'start at end resets slider to 0')
assert.equal(els.controlPause.hidden, false)
assert.equal(els.controlStart.hidden, true)

// Animation advances and completes (time0 = 0 after the reset above)
pendingFrame(now + 26000 * 0.5)
assert.ok(Math.abs(Number(els.controlStep.value) - 0.5) < 1e-9, 'mid-animation value ~0.5')
pendingFrame(now + 26000 * 1.2)
assert.equal(Number(els.controlStep.value), 1, 'completes at 1')
assert.equal(els.controlStart.hidden, false)
assert.equal(els.controlPause.hidden, true)

// Slider input while idle
els.controlStep.value = '0.25'
els.controlStep.dispatch('input')
assert.equal(Number(els.controlStep.value), 0.25)

// End / begin buttons
els.controlEnd.dispatch('click')
assert.equal(Number(els.controlStep.value), 1, 'end jumps to 1')
assert.equal(els.controlStart.hidden, false)
els.controlBegin.dispatch('click')
assert.equal(Number(els.controlStep.value), 0, 'begin jumps to 0')

// Pause stops the animation
els.controlStart.dispatch('click') // restart from 0
assert.notEqual(pendingFrame, null, 'frame scheduled after start')
els.controlPause.dispatch('click')
assert.equal(pendingFrame, null, 'frame cancelled on pause')
assert.equal(els.controlStart.hidden, false)

console.log('smoke test passed')
