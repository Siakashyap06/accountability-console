// 14 St–Union Sq · prototype data for the speculative world (NYC, 2035).

const HARMS = {
  followed: 'Being followed',
  touched: 'Unwanted touching',
  comments: 'Verbal harassment',
  flashing: 'Indecent exposure',
  filmed: 'Filmed without consent',
  sos: 'SOS, no details',
}

// level: street or underground. Positions on the station section are computed in app.js.
const ZONES = {
  exitW: { name: 'West entrance', level: 'Street' },
  exitE: { name: 'East entrance', level: 'Street' },
  mezz: { name: 'Mezzanine', level: 'Underground' },
  pass: { name: 'L transfer passage', level: 'Underground' },
  lplat: { name: 'L platform', level: 'Underground' },
  nqrw: { name: 'N Q R W platform', level: 'Underground' },
  up456: { name: '4 5 6 platform', level: 'Underground' },
}

const STAFF = [
  { name: 'J. Reyes', code: 'JR', post: 'mezz' },
  { name: 'A. Okafor', code: 'AO', post: 'lplat' },
  { name: 'M. Chen', code: 'MC', post: 'up456' },
]

// Open when the screen loads, then arriving live (`at` = seconds after load)
const OPEN_AT_START = [
  { id: 'R-20874', harm: 'followed', zone: 'exitE', ago: 150, police: true, note: 'Man followed me from the L platform up the stairs.' },
  { id: 'R-20875', harm: 'touched', zone: 'pass', ago: 45, police: false, note: 'Crowded near the stairs. Lights are out in the passage.' },
]
const INCOMING = [
  { at: 40, id: 'R-20876', harm: 'sos', zone: 'mezz', police: true, note: 'No message. Rider pressed SOS.' },
  { at: 95, id: 'R-20877', harm: 'followed', zone: 'exitW', police: true, note: 'Same man as before? He is waiting by the stairs.', stillNeedsHelp: true },
  { at: 150, id: 'R-20878', harm: 'filmed', zone: 'nqrw', police: false, note: 'Someone filming under my skirt on the platform.' },
  { at: 215, id: 'R-20879', harm: 'flashing', zone: 'up456', police: false, note: 'Man exposing himself at the north end.' },
]

// Rules of the world: the Public Space Accountability Act (2034)
const RULES = { standardSecs: 300, delayedLimit: 6, pauseLimitMin: 15 }

// Severity used with waiting time to order the queue (higher first)
const SEVERITY = { sos: 3, touched: 2, followed: 2, filmed: 2, flashing: 1, comments: 1 }

// ---------- 30 nights of history, generated from a fixed seed so it is the same every time ----------
const HISTORY = (() => {
  let s = 20351117
  const rnd = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const pick = (w) => { let r = rnd() * w.reduce((a, [, p]) => a + p, 0); for (const [v, p] of w) { if ((r -= p) <= 0) return v } return w[0][0] }
  const zoneW = [['pass', 30], ['lplat', 21], ['exitE', 15], ['mezz', 12], ['nqrw', 11], ['up456', 7], ['exitW', 6]]
  const harmW = [['followed', 30], ['comments', 28], ['touched', 18], ['flashing', 10], ['filmed', 9], ['sos', 5]]
  const hourW = [[22, 10], [23, 16], [0, 22], [1, 24], [2, 16], [3, 8], [4, 4]]
  const end = new Date(2035, 10, 15) // last completed night: 15 Nov 2035 (tonight is the night of 16 Nov)
  const recs = [], pauses = []
  let id = 20180
  for (let d = 29; d >= 0; d--) {
    const day = new Date(end); day.setDate(end.getDate() - d)
    const weekend = day.getDay() === 5 || day.getDay() === 6
    const n = Math.round(2 + rnd() * 4 + (weekend ? 3 : 0))
    const night = []
    for (let i = 0; i < n; i++) {
      const hour = pick(hourW), min = Math.floor(rnd() * 60)
      const when = new Date(day); if (hour < 12) when.setDate(when.getDate() + 1); when.setHours(hour, min, 0, 0)
      let resp = Math.round(Math.exp(5.08 + (rnd() - 0.5) * 1.55 + (weekend ? 0.2 : 0)))
      const roll = rnd()
      let outcome = roll < 0.79 ? 'Confirmed safe' : roll < 0.93 ? 'No reply' : roll < 0.96 ? 'Still needed help' : 'Unresolved'
      if (outcome === 'Unresolved') resp = null
      night.push({ id: `R-${id++}`, when, harm: pick(harmW), zone: pick(zoneW), resp, outcome })
    }
    night.sort((a, b) => a.when - b.when).forEach((r) => recs.push(r))
    if ([22, 13, 4].includes(d)) pauses.push({ night: new Date(day), minutes: [12, 19, 10][[22, 13, 4].indexOf(d)], turnedAway: [2, 5, 2][[22, 13, 4].indexOf(d)] })
  }
  // renumber so IDs run in time order
  recs.forEach((r, i) => (r.id = `R-${20180 + i}`))
  return { recs, pauses, from: new Date(end.getTime() - 29 * 864e5), to: end }
})()
