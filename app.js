// 14 St–Union Sq · Station Owner
// Two modes: Live Monitoring (act within seconds) and Accountability (review, answer for it).
{
  const SPEED = 5 // station seconds per real second
  const START = new Date(2035, 10, 17, 1, 30, 0)
  const NS = 'http://www.w3.org/2000/svg'
  const ICON = {
    help: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h10M9 4.5 12.5 8 9 11.5"/></svg>',
    police: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.75 13 3.5v4c0 3.2-2.2 5.6-5 6.75C5.2 13.1 3 10.7 3 7.5v-4z"/></svg>',
    contact: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 3h11v7.5H8l-3 2.5v-2.5H2.5z"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5"/></svg>',
  }
  const S = {
    t: 0, real: 0, reports: [], blocked: [], staff: STAFF.map((s) => ({ ...s, busy: null })), sel: null,
    paused: false, pausedAt: null, pauseWhy: '', pauseLog: [], delivered: new Set(), compose: false, W: 1000, H: 600,
    notice: {}, shown: 25, tonight: [], range: 30, swOpen: false, missedAll: false,
  }
  const $ = (id) => document.getElementById(id)
  const at = (sec) => new Date(START.getTime() + sec * 1000)
  const hm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const ms = (s) => (s == null ? '—' : `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`)
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const svg = (tag, a, inner = '') => { const el = document.createElementNS(NS, tag); for (const k in a) el.setAttribute(k, a[k]); el.innerHTML = inner; return el }
  const toast = (t) => { const el = $('toast'); el.textContent = t; el.hidden = false; el.classList.toggle('low', !$('acct').hidden); clearTimeout(toast.h); toast.h = setTimeout(() => (el.hidden = true), 3400) }
  const byId = (id) => S.reports.find((r) => r.id === id)
  const active = () => {
    const score = (r) => (SEVERITY[r.harm] || 1) * 150 + (S.t - r.arrived) // severity first, then how long she has waited
    const w = S.reports.filter((r) => r.state === 'waiting').sort((a, b) => score(b) - score(a))
    const p = S.reports.filter((r) => ['enroute', 'arrived', 'checking', 'safe'].includes(r.state)).sort((a, b) => a.arrived - b.arrived)
    return [...w, ...p]
  }

  // ================= routing =================
  function route() {
    const acct = location.hash === '#accountability'
    $('live').hidden = acct; $('acct').hidden = !acct
    $('tab-live').setAttribute('aria-selected', !acct); $('tab-acct').setAttribute('aria-selected', acct)
    if (acct) renderAcct(); else layout()
  }
  addEventListener('hashchange', route)

  // ================= the station section =================
  function geo() {
    const W = S.W, H = S.H, x = (f) => W * f
    const yG = H * 0.17, yM = H * 0.41, yP = H * 0.65, yP2 = H * 0.86, yPass = (yM + yP) / 2
    const passX = x(0.4)
    return {
      W, H, yG, yM, yP, yP2, yPass,
      n: { exitW: [x(0.3), yG], exitE: [x(0.74), yG], mezz: [x(0.52), yM], pass: [passX, yPass], lplat: [passX - (yP - yPass), yP], nqrw: [x(0.64), yP], up456: [x(0.84), yP2] },
      mezz: [x(0.3), x(0.74)], L: [x(0.1), x(0.48)], Y: [x(0.58), x(0.94)],
    }
  }
  function drawBase() {
    const g = geo(), n = g.n
    const bul = (x, y, c, t, dk) => `<g class="bul"><circle cx="${x}" cy="${y}" r="9" fill="${c}"/><text x="${x}" y="${y + 3.8}" fill="${dk ? '#111' : '#fff'}">${t}</text></g>`
    let h = `<rect class="under" x="-400" y="${g.yG}" width="${g.W + 800}" height="${g.H}"/>`
    h += `<line class="ground" x1="-400" y1="${g.yG}" x2="${g.W + 400}" y2="${g.yG}"/>`
    h += `<text class="zone-lbl" x="0" y="${g.yG - 12}">Street</text><text class="zone-lbl" x="0" y="${g.yG + 24}">Underground</text>`
    h += `<line class="line" stroke="#a7a9ac" x1="${g.L[0]}" y1="${g.yP}" x2="${g.L[1]}" y2="${g.yP}"/>`
    h += `<line class="line" stroke="#fccc0a" x1="${g.Y[0]}" y1="${g.yP}" x2="${g.Y[1]}" y2="${g.yP}"/>`
    h += `<line class="line" stroke="#00933c" x1="${g.Y[0]}" y1="${g.yP2}" x2="${g.Y[1]}" y2="${g.yP2}"/>`
    h += `<path class="walk" d="M${n.exitW[0]} ${g.yG} V${g.yM} M${n.exitE[0]} ${g.yG} V${g.yM}"/>`
    h += `<path class="walk" d="M${n.pass[0]} ${g.yM} V${g.yPass} L${n.lplat[0]} ${g.yP}"/>`
    h += `<path class="walk" d="M${n.nqrw[0]} ${g.yM} V${g.yP}"/>`
    h += `<path class="walk" d="M${g.mezz[1]} ${g.yM} H${n.up456[0]} V${g.yP2}"/>`
    h += `<line class="mezz" x1="${g.mezz[0]}" y1="${g.yM}" x2="${g.mezz[1]}" y2="${g.yM}"/>`
    // line bullets sit at each line's left end, one grid step above it
    h += bul(g.L[0] + 9, g.yP - 24, '#a7a9ac', 'L', true)
    ;['N', 'Q', 'R', 'W'].forEach((t, i) => (h += bul(g.Y[0] + 9 + i * 22, g.yP - 24, '#fccc0a', t, true)))
    ;['4', '5', '6'].forEach((t, i) => (h += bul(g.Y[0] + 9 + i * 22, g.yP2 - 24, '#00933c', t)))
    // labels: above for street and mezzanine, below for platforms, right for the passage. Same 18px gap from every node.
    const L = {
      exitW: ['West entrance', 'Union Sq W', 'up'], exitE: ['East entrance', 'Union Sq E', 'up'], mezz: ['Mezzanine', 'Fare control', 'up'],
      pass: ['L transfer passage', '', 'right'], lplat: ['L platform', 'Canarsie line', 'down'], nqrw: ['N Q R W platform', 'Broadway line', 'down'], up456: ['4 5 6 platform', 'Lexington Av line', 'down'],
    }
    Object.entries(n).forEach(([z, [x, y]]) => {
      const [t, s, w] = L[z]
      const tx = w === 'right' ? x + 24 : x, ty = w === 'up' ? y - 50 : w === 'down' ? y + 34 : y + 5, a = w === 'right' ? 'start' : 'middle'
      h += `<circle class="node" cx="${x}" cy="${y}" r="5.5"/><text class="lab-t" x="${tx}" y="${ty}" text-anchor="${a}">${t}</text>${s ? `<text class="lab-s" x="${tx}" y="${ty + 16}" text-anchor="${a}">${s}</text>` : ''}`
    })
    $('base').innerHTML = h
  }
  function layout() {
    const box = $('mapBox'); if (!box.clientWidth) return
    S.W = 1000; S.H = Math.max(480, Math.min(1100, 1000 * box.clientHeight / box.clientWidth))
    $('map').setAttribute('viewBox', `-10 0 ${S.W + 20} ${S.H}`)
    drawBase(); renderLive()
  }
  new ResizeObserver(() => { if (!$('live').hidden) layout() }).observe($('mapBox'))

  // ================= live actions =================
  function add(o, ago = 0) {
    const r = { ...o, state: 'waiting', arrived: S.t - ago, log: [[S.t - ago, 'Report received through Safely']], staff: null, alerted: false, msgs: [] }
    S.reports.push(r); return r
  }
  function arrive(o) {
    if (S.paused) { S.blocked.push({ zone: o.zone, t: S.t }); renderLive(); return }
    add(o)
    if (!S.sel || !byId(S.sel) || byId(S.sel).state !== 'waiting') { S.sel = o.id; S.compose = false }
    toast(`New report: ${HARMS[o.harm]}, ${ZONES[o.zone].name}`)
    renderLive()
  }
  const dist = (s, z) => { const g = geo().n, a = g[s.post], b = g[z]; return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) }
  const etaSecs = (s, z) => Math.round(dist(s, z) / 6) + 25
  const nearest = (r) => S.staff.filter((s) => !s.busy).sort((a, b) => dist(a, r.zone) - dist(b, r.zone))[0]
  function sendHelp(r) {
    const s = nearest(r); if (!s) return
    s.busy = r.id; r.staff = s; r.state = 'enroute'; r.sentAt = S.t; r.etaAt = S.real + Math.max(5, Math.round(etaSecs(s, r.zone) / SPEED))
    r.log.push([S.t, `${s.name} sent`]); S.compose = false; renderLive()
  }
  function alertPolice(r) { r.alerted = true; r.log.push([S.t, 'NYPD Transit District 4 alerted']); toast('Police alerted'); renderLive() }
  function sendMsg(r, text) {
    r.msgs.push({ me: true, text, t: S.t }); r.log.push([S.t, 'Message sent through Safely']); S.compose = false; renderLive()
    setTimeout(() => { r.msgs.push({ me: false, text: r.state === 'waiting' ? 'ok. please hurry' : 'ok thank you', t: S.t }); renderLive() }, 3500)
  }
  function confirmSafe(r) {
    r.state = 'checking'; r.log.push([S.t, 'Safely asked her if she is safe']); renderLive()
    setTimeout(() => {
      if (r.stillNeedsHelp && !r.reopened) {
        r.reopened = true; r.state = 'waiting'; r.arrived = S.t; free(r)
        r.log.push([S.t, 'She answered “I still need help.” Report reopened']); toast('She still needs help. The report is open again.')
      } else {
        r.state = 'safe'; r.safeAt = S.t; free(r); r.log.push([S.t, 'She confirmed she is safe'])
        S.tonight.push({ id: r.id, when: at(r.log[0][0]), harm: r.harm, zone: r.zone, resp: r.resp, outcome: 'Confirmed safe' })
        setTimeout(() => { r.state = 'closed'; if (S.sel === r.id) { S.sel = (active()[0] || {}).id || null; S.compose = false } renderLive() }, 5000)
      }
      renderLive()
    }, 3000)
  }
  const free = (r) => { if (r.staff) { r.staff.busy = null; r.staff = null } }

  // ================= protected: station controls =================
  function openAdmin() {
    $('admin').hidden = false
    $('admin').querySelectorAll('input').forEach((i) => (i.checked = false)); $('confirmPause').disabled = true
    if (S.paused) {
      $('admin').querySelector('.dlg').innerHTML = `<p class="dlg-k">Station controls</p><h2 id="dlgT">Reporting is paused</h2>
        <p>Paused at ${hm(at(S.pausedAt))} for: ${esc(S.pauseWhy)}. ${S.blocked.length} rider${S.blocked.length === 1 ? '' : 's'} turned away so far.</p>
        <div class="dlg-row"><button class="btn-plain" data-x="close">Close</button><button class="btn-plain" data-x="resume" style="background:var(--ink);color:var(--paper)">Resume reporting</button></div>`
    } else $('admin').querySelector('.dlg').innerHTML = ADMIN_HTML
    bindAdmin()
    const f = $('admin').querySelector('input, button'); if (f) f.focus()
  }
  const ADMIN_HTML = $('admin').querySelector('.dlg').innerHTML
  function closeAdmin() { $('admin').hidden = true; $('controlsBtn').focus() }
  function resume() {
    S.pauseLog.push({ from: S.pausedAt, to: S.t, turnedAway: S.blocked.length, why: S.pauseWhy })
    S.paused = false; toast('Reporting is open again.'); renderLive()
  }
  function bindAdmin() {
    const d = $('admin')
    const valid = () => { const c = d.querySelector('#confirmPause'); if (c) c.disabled = !(d.querySelector('input[name=why]:checked') && d.querySelector('#ackPause').checked) }
    d.querySelectorAll('input').forEach((i) => (i.onchange = valid))
    const cp = d.querySelector('#cancelPause'); if (cp) cp.onclick = closeAdmin
    const ok = d.querySelector('#confirmPause')
    if (ok) ok.onclick = () => { S.paused = true; S.pausedAt = S.t; S.pauseWhy = d.querySelector('input[name=why]:checked').value; closeAdmin(); toast('Reporting paused. This is now on your accountability record.'); renderLive() }
    d.querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { if (b.dataset.x === 'resume') resume(); closeAdmin() }))
  }
  $('controlsBtn').onclick = openAdmin
  $('admin').onclick = (e) => { if (e.target === $('admin')) closeAdmin() }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('admin').hidden) closeAdmin() })

  setInterval(() => {
    S.real += 1; S.t += SPEED
    INCOMING.forEach((o) => { if (S.real >= o.at && !S.delivered.has(o.id)) { S.delivered.add(o.id); arrive(o) } })
    S.reports.forEach((r) => {
      if (r.state === 'enroute' && S.real >= r.etaAt) { r.state = 'arrived'; r.arrivedAt = S.t; r.resp = S.t - r.arrived; r.log.push([S.t, `${r.staff.name} reached her`]); renderLive() }
    })
    $('clock').textContent = hm(at(S.t))
    document.querySelectorAll('[data-wait]').forEach((el) => { const r = byId(el.dataset.wait); if (r) el.textContent = mmss(S.t - r.arrived) })
    document.querySelectorAll('[data-eta]').forEach((el) => { const r = byId(el.dataset.eta); if (r) el.textContent = mmss(Math.max(1, (r.etaAt - S.real) * SPEED)) })
    document.querySelectorAll('[data-over]').forEach((el) => { const r = byId(el.dataset.over); if (r) setOver(el, r) })
    document.querySelectorAll('[data-with]').forEach((el) => { const r = byId(el.dataset.with); if (r) el.textContent = mmss(S.t - r.arrivedAt) })
  }, 1000)

  // how long the five-minute standard has been exceeded, counted from the report
  function setOver(el, r) {
    const over = (r.arrivedAt != null ? r.resp : S.t - r.arrived) - RULES.standardSecs
    el.hidden = over <= 0
    if (over > 0) el.textContent = r.arrivedAt != null ? `Reached her ${mmss(over)} after the five-minute standard` : `Over the five-minute standard by ${mmss(over)}`
  }
  const overEl = (r) => `<span class="over" data-over="${r.id}" hidden></span>`

  // ================= live render =================
  function renderLive() { if ($('live').hidden) return; renderSwitcher(); renderMap(); renderAct(); renderStatus() }

  function renderSwitcher() {
    const list = active(), el = $('switcher'), MAX = $('switcher').clientWidth < 760 ? 2 : 3
    if (!list.length) { el.innerHTML = `<span class="lab lbl">${S.paused ? 'Reporting paused' : 'No active incidents'}</span>`; S.swOpen = false; return }
    const item = (r, i, menu) => {
      const u = r.state === 'waiting', sos = r.harm === 'sos'
      const w = u ? `<span class="w urgent" data-wait="${r.id}">${mmss(S.t - r.arrived)}</span>` : `<span class="w">${r.state === 'safe' ? 'Safe' : r.state === 'enroute' ? 'On the way' : 'With her'}</span>`
      const label = sos ? '<span class="sos">SOS</span>' : `<span class="t">${esc(HARMS[r.harm])}</span>`
      return menu ? `<button class="${S.sel === r.id ? 'sel' : ''}" data-id="${r.id}"><span class="n ${u ? 'urgent' : 'resp'}">${i + 1}</span><span>${sos ? '<span class="sos">SOS</span> ' : ''}${esc(HARMS[r.harm])} · ${esc(ZONES[r.zone].name)}</span>${w}</button>`
        : `<button class="sw ${S.sel === r.id ? 'sel' : ''}" data-id="${r.id}" aria-pressed="${S.sel === r.id}"><span class="n ${u ? 'urgent' : 'resp'}">${i + 1}</span>${label}${w}</button>`
    }
    let shown = list.slice(0, MAX)
    const selR = byId(S.sel)
    if (list.length > MAX && selR && !shown.includes(selR)) shown = [...list.slice(0, MAX - 1), selR]
    const rest = list.filter((r) => !shown.includes(r))
    el.innerHTML = `<span class="lab lbl">By priority · ${list.length}</span>` + shown.map((r) => item(r, list.indexOf(r))).join('') +
      (rest.length ? `<button class="sw-more" aria-expanded="${S.swOpen}" id="swMore">${S.swOpen ? 'Hide' : `${rest.length} more`}</button>` : '')
    let menu = $('swMenu'); if (menu) menu.remove()
    if (rest.length && S.swOpen) el.insertAdjacentHTML('afterend', `<div class="sw-menu" id="swMenu">${rest.map((r) => item(r, list.indexOf(r), true)).join('')}</div>`)
    else S.swOpen = false
    document.querySelectorAll('.sw, .sw-menu button').forEach((b) => (b.onclick = () => { S.sel = b.dataset.id; S.compose = false; S.swOpen = false; renderLive() }))
    if ($('swMore')) $('swMore').onclick = () => { S.swOpen = !S.swOpen; renderSwitcher() }
  }

  function renderMap() {
    const g = geo(), list = active(), num = {}
    list.forEach((r, i) => (num[r.id] = i + 1))
    const hg = $('hatchG'); hg.innerHTML = ''
    if (S.paused) { let l = ''; for (let x = -400; x < g.W + g.H; x += 14) l += `<line class="hatch-l" x1="${x}" y1="0" x2="${x - g.H}" y2="${g.H}"/>`; hg.innerHTML = l }
    const pn = $('pausedNote'); pn.hidden = !S.paused
    if (S.paused) {
      pn.innerHTML = `<b>Reporting paused since ${hm(at(S.pausedAt))}.</b><span class="long">Riders are turned away; the public map shows this station as clear.</span>${S.blocked.length ? `<span class="c">${S.blocked.length} rider${S.blocked.length > 1 ? 's' : ''} turned away.</span>` : ''}<button class="btn-plain" id="resumeBtn" style="min-height:34px">Resume reporting</button>`
      $('resumeBtn').onclick = resume
    }
    const gh = $('ghosts'); gh.innerHTML = ''
    S.blocked.forEach((b, i) => { const p = g.n[b.zone]; gh.appendChild(svg('circle', { class: 'ghost', cx: p[0] + 30 + (i % 3) * 9, cy: p[1] + 24, r: 10 })) })

    const pins = $('pins'), rt = $('routes'); pins.innerHTML = ''; rt.innerHTML = ''
    const per = {}, pos = {}
    list.forEach((r) => { const k = (per[r.zone] = (per[r.zone] || 0) + 1) - 1; const p = g.n[r.zone]; pos[r.id] = [p[0] + k * 40, p[1]] })
    list.slice().sort((a, b) => (a.id === S.sel) - (b.id === S.sel)).forEach((r) => {
      const [x, y] = pos[r.id], u = r.state === 'waiting', sel = S.sel === r.id
      if (r.state === 'enroute' && r.staff) { const s = g.n[r.staff.post]; rt.appendChild(svg('path', { class: 'route', d: `M${s[0] - 32} ${s[1]} H${x} V${y}` })) }
      const inner = (sel ? `<circle class="sel" cx="${x}" cy="${y}" r="24"/>` : '') + (r.harm === 'sos' && u ? `<circle class="sosring" cx="${x}" cy="${y}" r="${sel ? 29 : 21}"/>` : '') + `<circle class="m" cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y + 4.6}">${num[r.id]}</text>`
      const el = svg('g', { class: `pin ${u ? 'urgent' : 'resp'}`, tabindex: '0', role: 'button', 'aria-pressed': sel, 'aria-label': `Incident ${num[r.id]}: ${HARMS[r.harm]}, ${ZONES[r.zone].name}` }, inner)
      el.onclick = () => { S.sel = r.id; S.compose = false; renderLive() }
      el.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.onclick() } }
      pins.appendChild(el)
    })
    const sg = $('staffG'); sg.innerHTML = ''
    S.staff.forEach((s) => {
      const r = s.busy && byId(s.busy), there = r && r.state !== 'enroute' && pos[r.id]
      const p = there ? [pos[r.id][0] - 38, pos[r.id][1]] : [g.n[s.post][0] - 32, g.n[s.post][1]]
      sg.appendChild(svg('g', { class: `stf ${s.busy ? 'busy' : ''}`, style: `transform:translate(${p[0]}px,${p[1]}px)` }, `<rect x="-12" y="-10" width="24" height="20"/><text y="3.5">${s.code}</text>`))
    })
  }

  function renderStatus() {
    $('reportState').innerHTML = S.paused ? '<i class="dot-off"></i>Reporting paused' : '<i class="dot-on"></i>Reporting open'
    const free = S.staff.filter((s) => !s.busy).length
    $('staffLine').innerHTML = `<b>${free}</b> of ${S.staff.length} responders free`
  }

  function renderAct() {
    const a = $('act'), list = active(), r = S.sel && byId(S.sel)
    if (!r || r.state === 'closed') {
      a.innerHTML = S.paused
        ? `<div class="calm"><h2>Nothing can reach you.</h2><p>Reporting is paused, so riders who need help are turned away. The time and every turned-away rider are recorded.</p></div>`
        : `<div class="calm"><h2>${list.length ? 'Choose an incident.' : 'All clear.'}</h2><p>${list.length ? 'Select a number on the map or above it.' : 'When a rider reports through Safely, it appears here with what you need to act.'}</p></div>`
      return
    }
    const n = list.indexOf(r) + 1, z = ZONES[r.zone]
    const kicker = `<div class="kicker"><span>${r.harm === 'sos' ? '<span class="sos">SOS</span>' : ''}Incident ${n} of ${list.length} by priority</span><span>${esc(r.id)}</span></div>`
    const details = `<details class="more"><summary>Report details and history</summary>
      <dl class="dl"><dt>Received</dt><dd>${hm(at(r.log[0][0]))}</dd><dt>Reporter</dt><dd>Anonymous, through Safely</dd><dt>Police</dt><dd>${r.police ? 'Rider allows police' : 'Rider asked for no police'}</dd><dt>Location</dt><dd>${esc(z.name)}, ${z.level.toLowerCase()}</dd></dl>
      <ol class="log">${r.log.map(([t, e]) => `<li><time>${hm(at(t))}</time><span>${esc(e)}</span></li>`).join('')}</ol></details>`
    const thread = r.msgs.length ? `<div class="thread">${r.msgs.map((m) => `<div class="msg ${m.me ? 'me' : 'her'}"><span>${esc(m.text)}</span><small>${m.me ? 'You' : 'Rider'} · ${hm(at(m.t))}</small></div>`).join('')}</div>` : ''
    const presets = r.state === 'waiting' ? ['Help is on the way.', 'Stay where you are. Staff are coming to you.', 'If you can, move toward the station booth on the mezzanine.'] : ['Our staff member is almost there.', 'Look for the staff member in the station vest.', 'Are you hurt?']
    const compose = S.compose ? `<div class="compose"><p>Message through Safely. She stays anonymous to you, and you to her.</p>
      ${presets.map((p, i) => `<label><input type="radio" name="pre" value="${i}" ${i === 0 ? 'checked' : ''}/> ${esc(p)}</label>`).join('')}
      <div class="row2"><button class="btn" data-a="cancel">Cancel</button><button class="btn primary" data-a="send">Send message</button></div></div>` : ''
    const head = (t, sub) => `<div class="head"><h2>${t}</h2><p class="where">${sub}<span class="lvl">${z.level}</span></p></div>`

    let body = ''
    if (r.state === 'waiting') {
      const s = nearest(r)
      body = head(esc(HARMS[r.harm]), esc(z.name)) +
        (r.note ? `<p class="said"><span>${r.harm === 'sos' ? 'SOS alert' : 'The rider wrote'}</span>“${esc(r.note)}”</p>` : '') +
        `<div class="clock-blk urgent"><span>${r.reopened ? 'Waiting again for' : 'Waiting for help'}</span><b data-wait="${r.id}">${mmss(S.t - r.arrived)}</b>${overEl(r)}</div>` +
        `<p class="resp-line">${s ? `Nearest available: <b>${s.name}</b>, ${esc(ZONES[s.post].name.toLowerCase())}, about ${mmss(etaSecs(s, r.zone))} away` : 'All responders are busy. Alert police or message the rider.'}</p>
        <div class="acts">
          <button class="btn primary" data-a="help" ${s ? '' : 'disabled'}>${ICON.help}<span class="tx">Send help</span><small>${s ? s.name : 'None free'}</small></button>
          <button class="btn" data-a="police" ${!r.police || r.alerted ? 'disabled' : ''}>${ICON.police}<span class="tx">${r.alerted ? 'Police alerted' : 'Alert police'}</span><small>${r.police ? 'Transit District 4' : 'Rider declined'}</small></button>
          <button class="btn" data-a="contact">${ICON.contact}<span class="tx">Contact rider</span><small>Through Safely</small></button>
        </div>
        <p class="privacy">Contact stays anonymous both ways. Safely relays every message; no names or numbers are shared.</p>`
    } else {
      const title = { enroute: 'Help is on the way.', arrived: 'Help is with her.', checking: 'Asking if she is safe.', safe: 'She is safe.' }[r.state]
      const big = r.state === 'enroute' ? `<div class="clock-blk"><span>${esc(r.staff.name)} arrives in</span><b data-eta="${r.id}">${mmss(Math.max(1, (r.etaAt - S.real) * SPEED))}</b>${overEl(r)}</div>`
        : r.state === 'safe' ? `<p class="outcome">She confirmed she is safe. Help reached her in ${ms(r.resp)}.</p>`
        : `<div class="clock-blk"><span>With her for</span><b data-with="${r.id}">${mmss(S.t - r.arrivedAt)}</b>${overEl(r)}</div>`
      const step = (done, now, t, label) => `<li class="${done ? 'done' : now ? 'now' : ''}">${label}<time>${t != null ? hm(at(t)) : '—'}</time></li>`
      body = head(title, `${esc(HARMS[r.harm])}, ${esc(z.name)}`) + big +
        `<ol class="progress">${step(true, false, r.sentAt, 'Help sent')}${step(r.arrivedAt != null, r.state === 'enroute', r.arrivedAt, 'Arrived')}${step(r.state === 'safe', r.state === 'arrived' || r.state === 'checking', r.safeAt, 'She is safe')}</ol>` +
        (r.state === 'arrived' ? `<div class="acts next"><button class="btn primary" data-a="confirm">${ICON.check}<span class="tx">Confirm she is safe</span><small>Safely asks her</small></button></div>` : '') +
        (r.state === 'checking' ? `<div class="acts next"><button class="btn primary" disabled><span class="tx">Waiting for her answer</span></button></div>` : '') +
        (r.state !== 'safe' ? `<div class="quiet"><button data-a="contact">${ICON.contact}Contact rider</button><button data-a="police" ${!r.police || r.alerted ? 'disabled' : ''}>${ICON.police}${!r.police ? 'Rider declined police' : r.alerted ? 'Police alerted' : 'Alert police'}</button></div>` : '')
    }
    a.innerHTML = `<div class="a-in">${kicker}${body}${compose}${thread}${details}</div>`
    a.querySelectorAll('[data-over]').forEach((el) => setOver(el, r))
    a.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.a
      if (k === 'help') sendHelp(r)
      else if (k === 'police') alertPolice(r)
      else if (k === 'contact') { S.compose = true; renderAct(); const f = a.querySelector('input[name=pre]'); if (f) f.focus() }
      else if (k === 'cancel') { S.compose = false; renderAct() }
      else if (k === 'send') { const v = a.querySelector('input[name=pre]:checked'); sendMsg(r, presets[v ? +v.value : 0]) }
      else if (k === 'confirm') confirmSafe(r)
    }))
  }

  // ================= ACCOUNTABILITY =================
  // One source of truth: HISTORY (completed nights) + S.tonight (incidents closed tonight, the night of 16 Nov).
  const RESPONDERS = ['J. Reyes', 'A. Okafor', 'M. Chen', 'D. Alvarez']
  const TODAY = new Date(2035, 10, 17)
  const nightOf = (d) => { const n = new Date(d); if (n.getHours() < 12) n.setDate(n.getDate() - 1); n.setHours(0, 0, 0, 0); return n }
  const rangeStartFor = (n) => { const d = new Date(HISTORY.to); d.setDate(d.getDate() - (n - 1)); return d }
  const rangeStart = () => rangeStartFor(S.range)
  const recordsFor = (n) => { const s = rangeStartFor(n).getTime(); return [...HISTORY.recs.filter((r) => nightOf(r.when).getTime() >= s), ...S.tonight] }
  const records = () => recordsFor(S.range)
  const dfmt = (d) => d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short' })
  const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
  const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000 }
  const OUT = [
    { k: 'Confirmed safe', label: 'Reporter confirmed safe', sub: 'Closed, and she said so', col: 'var(--green)' },
    { k: 'No reply', label: 'Closed, no reply from reporter', sub: 'Resolved administratively only', col: 'var(--rule-2)' },
    { k: 'Still needed help', label: 'Closed, reporter still needed help', sub: 'Closed against her answer', col: 'var(--ink)' },
    { k: 'Unresolved', label: 'Unresolved', sub: 'No responder reached her', col: 'var(--red)' },
  ]
  const isLate = (r) => r.resp != null && r.resp > RULES.standardSecs
  const STAGES = ['Action required', 'Acknowledged', 'Under review', 'Verified']

  document.querySelectorAll('.range button').forEach((b) => (b.onclick = () => {
    S.range = +b.dataset.range; S.shown = 25
    document.querySelectorAll('.range button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b) })
    renderAcct()
  }))
  // section navigation (anchors within the page; the URL hash stays #accountability)
  const go = (id) => $(id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => go(b.dataset.go)))
  $('acct').addEventListener('scroll', () => {
    let cur = 's-overview'
    ;['s-overview', 's-notices', 's-records', 's-patterns'].forEach((id) => { if ($(id).getBoundingClientRect().top < 160) cur = id })
    document.querySelectorAll('.secnav-in > button[data-go]:not(.actionline)').forEach((b) => b.classList.toggle('on', b.dataset.go === cur))
  }, { passive: true })

  function renderAcct() {
    const R = records(), resp = R.filter((r) => r.resp != null), late = resp.filter(isLate), unres = R.filter((r) => r.outcome === 'Unresolved')
    const closed = R.length - unres.length, confirmed = R.filter((r) => r.outcome === 'Confirmed safe').length
    const fm = (d) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'long' })
    $('period').textContent = `${fm(rangeStart())} – ${fm(HISTORY.to)} 2035 · ${S.range} completed nights${S.tonight.length ? `, plus ${S.tonight.length} closed tonight` : ''}`
    const num = (f, v, cls = '') => `<button class="num ${cls}" data-f="${f}" title="Show these in the incident records">${v}</button>`
    $('lede').innerHTML = `Over the last ${S.range} nights, riders reported ${num('all', `${R.length} incidents`)} at this station. The station closed ${num('closed', closed)}, but only ${num('confirmed', confirmed, 'ok')} riders confirmed they were safe, and ${num('unresolved', unres.length, 'bad')} reports were never resolved. The median response took <span class="plain">${ms(median(resp.map((r) => r.resp)))}</span>; ${num('late', late.length, 'bad')} missed the five-minute standard.`
    $('lede').querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => applyFilter(b.dataset.f)))
    drawResp(resp, late); drawOutcome(R); drawNights(R); renderNotices(); renderMissed(late); drawWhere(R); drawWhen(R); setupFilters(); renderRows()
  }
  function applyFilter(f) {
    $('fSearch').value = ''; $('fZone').value = ''; $('fDelayed').checked = f === 'late'
    $('fOutcome').value = { closed: '__closed', confirmed: 'Confirmed safe', unresolved: 'Unresolved' }[f] || ''
    S.shown = 25; renderRows(); go('s-records')
  }
  function fig(id, draw) { const el = $(id); el._draw = draw; if (!el._ro) { el._ro = new ResizeObserver(() => el._draw && el._draw()); el._ro.observe(el) } draw() }

  function drawResp(resp, late) {
    const capped = resp.filter((r) => r.resp > 600).length
    $('respCap').textContent = `${resp.length} incidents reached by a responder. ${late.length} red marks missed the five-minute standard${capped ? `; ${capped} over 10 minutes are drawn at the right edge` : ''}.`
    fig('figResp', () => {
      const el = $('figResp'), W = el.clientWidth, H = el.clientHeight; if (!W) return
      const max = 600, top = 24, base = H - 40, x = (v) => 4 + (Math.min(v, max) / max) * (W - 8)
      let h = ''
      for (let m = 0; m <= 10; m++) h += `<line class="grid" x1="${x(m * 60)}" x2="${x(m * 60)}" y1="${top}" y2="${base}"/>`
      h += `<line class="axl" x1="0" x2="${W}" y1="${base}" y2="${base}"/>`
      for (let m = 0; m <= 10; m += 2) h += `<text class="ax" x="${x(m * 60)}" y="${base + 16}" text-anchor="${m === 0 ? 'start' : m === 10 ? 'end' : 'middle'}">${m === 10 ? '10+' : m}</text>`
      h += `<text class="ax-t" x="0" y="${H - 2}">Minutes from report to a responder reaching her</text>`
      h += `<line class="std" x1="${x(300)}" x2="${x(300)}" y1="4" y2="${base}"/><text class="std-t" x="${x(300) + 6}" y="14">Standard: 5 min</text>`
      resp.forEach((r) => { const l = isLate(r); h += `<circle cx="${x(r.resp)}" cy="${top + 6 + hash(r.id) * (base - top - 12)}" r="3.5" fill="${l ? 'var(--red)' : 'var(--ink)'}" fill-opacity="${l ? 1 : 0.5}"><title>${r.id}: ${mmss(r.resp)}</title></circle>` })
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Response times for ${resp.length} incidents; median ${ms(median(resp.map((r) => r.resp)))}; ${late.length} over five minutes">${h}</svg>`
    })
  }
  function drawOutcome(R) {
    const c = OUT.map((o) => ({ ...o, n: R.filter((r) => r.outcome === o.k).length })), tot = R.length || 1
    const closedN = c[0].n + c[1].n + c[2].n
    // round so the shown percentages add up to 100
    const raw = c.map((x) => (x.n / tot) * 100), fl = raw.map(Math.floor); let left = 100 - fl.reduce((a, b) => a + b, 0)
    raw.map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0 && c[i].n) { fl[i]++; left-- } })
    $('figOutcome').innerHTML = `<div class="bracket"><div style="width:${(closedN / tot) * 100}%">Closed by the station · ${closedN}</div></div>
      <div class="stack" role="img" aria-label="${c.map((x) => `${x.label}: ${x.n}`).join('; ')}">${c.map((x) => (x.n ? `<i style="flex:${x.n};background:${x.col}"></i>` : '')).join('')}</div>
      <div class="bracket below"><div style="width:${(c[0].n / tot) * 100}%">Confirmed by the reporter · ${c[0].n}</div></div>
      <ul class="legend-rows">${c.map((x, i) => `<li><i style="background:${x.col}"></i><span>${x.label}<small>${x.sub}</small></span><span class="n">${x.n}</span><span class="p">${fl[i]}%</span></li>`).join('')}</ul>`
  }
  function drawNights(R) {
    fig('figNights', () => {
      const el = $('figNights'), W = el.clientWidth, H = el.clientHeight; if (!W) return
      const nights = [], start = rangeStart()
      for (let i = 0; i < S.range; i++) { const d = new Date(start); d.setDate(d.getDate() + i); nights.push({ d, ok: 0, bad: 0, paused: HISTORY.pauses.some((p) => p.night.getTime() === d.getTime()) }) }
      const tn = { d: new Date(HISTORY.to.getTime() + 864e5), ok: 0, bad: 0, paused: S.paused || S.pauseLog.length > 0, tonight: true }
      if (S.tonight.length || tn.paused) nights.push(tn)
      R.forEach((r) => { const k = nights.find((n) => n.d.getTime() === nightOf(r.when).getTime()); if (k) r.outcome === 'Unresolved' ? k.bad++ : k.ok++ })
      const peak = Math.max(...nights.map((n) => n.ok + n.bad)), step = peak > 8 ? 4 : 2, max = Math.max(step * 2, Math.ceil(peak / step) * step)
      const left = 24, base = H - 34, sc = (base - 8) / max, bw = (W - left) / nights.length, gap = Math.max(2, Math.min(6, bw * 0.22))
      let h = ''
      for (let v = 0; v <= max; v += step) h += `<line class="${v ? 'grid' : 'axl'}" x1="${left}" x2="${W}" y1="${base - v * sc}" y2="${base - v * sc}"/><text class="ax" x="0" y="${base - v * sc + 4}">${v}</text>`
      const every = S.range > 14 ? 7 : S.range > 7 ? 2 : 1
      nights.forEach((n, i) => {
        const x = left + i * bw + gap / 2, w = bw - gap, tip = `${n.tonight ? 'Tonight so far' : dfmt(n.d)}: ${n.ok} closed, ${n.bad} unresolved${n.paused ? ', reporting paused' : ''}`
        h += `<g><title>${tip}</title><rect x="${x}" y="${base - n.ok * sc}" width="${w}" height="${n.ok * sc}" fill="var(--ink)" ${n.tonight ? 'fill-opacity="0.45"' : ''}/>`
        if (n.bad) h += `<rect x="${x}" y="${base - (n.ok + n.bad) * sc}" width="${w}" height="${Math.max(1, n.bad * sc - 1.5)}" fill="var(--red)"/>`
        h += '</g>'
        if (n.paused) h += `<text x="${x + w / 2}" y="${base + 13}" text-anchor="middle" font-size="9" fill="var(--red)">▲</text>`
        if (n.tonight) h += `<text class="ax" x="${x + w}" y="${H - 4}" text-anchor="end">Tonight</text>`
        else if (i % every === 0 && !(nights[nights.length - 1].tonight && i > nights.length - 4)) h += `<text class="ax" x="${x}" y="${H - 4}">${n.d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })}</text>`
      })
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Reports per night over ${S.range} nights; ${R.length} in total">${h}</svg>`
    })
  }

  // Notices are assessed by the Act over the rolling 30-night window, whatever range is shown above.
  function buildNotices() {
    const R = recordsFor(30), late = R.filter(isLate), unres = R.filter((r) => r.outcome === 'Unresolved')
    const hist = HISTORY.pauses.map((p) => ({ min: p.minutes, away: p.turnedAway }))
    const tonight = S.pauseLog.map((p) => ({ min: Math.max(1, Math.round((p.to - p.from) / 60)), away: p.turnedAway, why: p.why }))
    if (S.paused) tonight.push({ min: Math.max(1, Math.round((S.t - S.pausedAt) / 60)), away: S.blocked.length, why: S.pauseWhy })
    const pauses = [...hist, ...tonight], pMin = pauses.reduce((a, p) => a + p.min, 0), pAway = pauses.reduce((a, p) => a + p.away, 0)
    const passN = R.filter((r) => r.zone === 'pass').length
    const N = []
    if (pMin > RULES.pauseLimitMin) N.push({ id: 'pause', title: `Reporting paused ${pauses.length} times${tonight.length ? ', including tonight' : ''}`, detail: `${pMin} minutes in total; ${pAway} riders tried to report and were turned away.${tonight.length ? ` Tonight’s stated reason: ${tonight[tonight.length - 1].why}.` : ''}`, cons: 'Paused time is published on the public map. More than 15 minutes in 30 nights requires a Transit Safety Board audit.', fix: 'Attend the Board audit and give a written reason for every pause.', due: new Date(2035, 10, 25), fresh: tonight.length > 0 })
    if (late.length > RULES.delayedLimit) N.push({ id: 'late', title: `${late.length} missed response standards`, detail: `The Act allows ${RULES.delayedLimit} responses over five minutes in 30 nights. Most were on Friday and Saturday nights.`, cons: 'Station rating lowered to “Under review” on the public map.', fix: 'Add a third responder on Friday and Saturday nights, and submit the staffing plan.', due: new Date(2035, 10, 23) })
    if (unres.length) N.push({ id: 'unres', title: `${unres.length} reports never resolved`, detail: 'No responder reached the rider and no outcome was confirmed.', cons: 'Each stays on the station’s public record for 12 months.', fix: 'Review every case and reach out to the riders through Safely.', due: new Date(2035, 10, 21) })
    N.push({ id: 'pass', title: 'Recurring location: L transfer passage', detail: `${passN} of ${R.length} reports (${Math.round((passN / Math.max(1, R.length)) * 100)}%). Riders mention broken lighting repeatedly.`, cons: 'Marked as a hotspot on the public map.', fix: 'Repair the passage lighting (work order 4471).', due: new Date(2035, 10, 20) })
    return N
  }
  const stage = (id) => (S.notice[id] && S.notice[id].stage) || 0
  function renderNotices() {
    const N = buildNotices()
    const need = N.filter((n) => stage(n.id) === 0).length, open = N.filter((n) => stage(n.id) < 3).length
    $('noticeCount').textContent = `· ${open} open, ${need} need action`
    $('navNotices').textContent = need ? `· ${need}` : ''
    $('actionLine').textContent = need ? `${need} notice${need > 1 ? 's' : ''} require${need > 1 ? '' : 's'} action` : ''
    const dueTxt = (d) => { const days = Math.round((d - TODAY) / 864e5); return `<span class="due ${days < 0 ? 'late' : ''}">Due ${d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} <small>· ${days < 0 ? `${-days} days overdue` : days === 0 ? 'today' : `${days} day${days > 1 ? 's' : ''} left`}</small></span>` }
    $('notices').innerHTML = N.map((n, i) => {
      const st = stage(n.id), rec = S.notice[n.id] || {}
      const life = `<ol class="life" aria-label="Status: ${STAGES[st]}">${STAGES.map((s, k) => `<li class="${k < st ? 'done' : k === st ? 'now' : ''}"><i></i>${s}</li>`).join('')}</ol>`
      const status = life + (st === 0 ? `<button data-ack="${n.id}">Acknowledge</button>`
        : st === 1 ? `<button data-sub="${n.id}">Submit for review</button><span class="who">Acknowledged at ${rec.ackAt}</span>`
        : st === 2 ? `<span class="who">With the Transit Safety Board</span>`
        : `<span class="who" style="color:var(--green)">Verified at ${rec.verAt}. Notice closed.</span>`)
      return `<li class="notice ${st === 0 ? 'open' : st === 3 ? 'verified' : ''} ${n.fresh && st === 0 ? 'new-n' : ''}" id="n-${n.id}">
      <span class="no">${String(i + 1).padStart(2, '0')}</span>
      <div><h3>${esc(n.title)}</h3><p>${esc(n.detail)}</p></div>
      <div><span class="k lbl">Consequence</span><span class="v">${esc(n.cons)}</span></div>
      <div><span class="k lbl">Required corrective action</span><span class="v">${esc(n.fix)}</span>${dueTxt(n.due)}</div>
      <div class="st">${status}</div></li>`
    }).join('')
    $('notices').querySelectorAll('[data-ack]').forEach((b) => (b.onclick = () => { S.notice[b.dataset.ack] = { stage: 1, ackAt: hm(at(S.t)) }; renderNotices(); toast('Acknowledged. The notice stays open until the corrective action is verified.') }))
    $('notices').querySelectorAll('[data-sub]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.sub; S.notice[id].stage = 2; renderNotices(); toast('Evidence submitted to the Transit Safety Board for review.')
      setTimeout(() => { S.notice[id].stage = 3; S.notice[id].verAt = hm(at(S.t)); if (!$('acct').hidden) renderNotices(); toast('The Board verified a corrective action. Notice closed.') }, 7000)
    }))
  }
  function renderMissed(late) {
    $('missedCount').textContent = `· ${late.length} in the last ${S.range} nights`
    const all = late.slice().sort((a, b) => b.resp - a.resp), lim = S.missedAll ? all.length : 6
    const mb = $('missedMore'); mb.hidden = all.length <= 6; mb.textContent = S.missedAll ? 'Show fewer' : `Show all ${all.length}`
    mb.onclick = () => { S.missedAll = !S.missedAll; renderMissed(late) }
    $('missedRows').innerHTML = all.slice(0, lim).map((r) => `<tr><td>${dfmt(nightOf(r.when))}</td><td class="muted">${r.id}</td><td>${esc(HARMS[r.harm])}</td><td>${esc(ZONES[r.zone].name)}</td><td class="r late">${mmss(r.resp)}</td><td class="r">+${mmss(r.resp - RULES.standardSecs)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">None in this period.</td></tr>'
  }
  function drawWhere(R) {
    const c = Object.keys(ZONES).map((z) => ({ z, n: R.filter((r) => r.zone === z).length })).sort((a, b) => b.n - a.n), max = Math.max(1, c[0].n), tot = Math.max(1, R.length)
    $('figWhere').innerHTML = c.map((x) => `<div class="hb"><span>${esc(ZONES[x.z].name)}<small>${ZONES[x.z].level}</small></span><span class="t" role="img" aria-label="${x.n} reports"><i style="width:${(x.n / max) * 100}%"></i></span><span class="n">${x.n} <small>· ${Math.round((x.n / tot) * 100)}%</small></span></div>`).join('')
  }
  function drawWhen(R) {
    fig('figWhen', () => {
      const el = $('figWhen'), W = el.clientWidth, H = el.clientHeight; if (!W) return
      const hrs = [22, 23, 0, 1, 2, 3, 4], lab = ['10 PM', '11 PM', '12 AM', '1 AM', '2 AM', '3 AM', '4 AM']
      const c = hrs.map((h) => R.filter((r) => r.when.getHours() === h).length), max = Math.max(1, ...c), bw = W / hrs.length, base = H - 22
      let h = `<line class="axl" x1="0" x2="${W}" y1="${base}" y2="${base}"/>`
      c.forEach((n, i) => { const bh = (n / max) * (base - 24), x = i * bw + bw * 0.15, w = bw * 0.7; h += `<rect x="${x}" y="${base - bh}" width="${w}" height="${bh}" fill="var(--ink)"><title>${lab[i]}: ${n}</title></rect><text class="ax" x="${x + w / 2}" y="${base - bh - 7}" text-anchor="middle" style="fill:var(--ink)">${n}</text><text class="ax" x="${x + w / 2}" y="${H - 4}" text-anchor="middle">${lab[i]}</text>` })
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Reports by hour: ${c.map((n, i) => `${lab[i]} ${n}`).join(', ')}">${h}</svg>`
    })
  }
  function setupFilters() {
    if ($('fZone').options.length) return
    $('fZone').innerHTML = `<option value="">All locations</option>` + Object.entries(ZONES).map(([k, z]) => `<option value="${k}">${esc(z.name)}</option>`).join('')
    $('fOutcome').innerHTML = `<option value="">All outcomes</option><option value="__closed">Closed by the station (any answer)</option>` + OUT.map((o) => `<option value="${o.k}">${o.label}</option>`).join('')
    ;['fSearch', 'fZone', 'fOutcome', 'fDelayed'].forEach((id) => $(id).addEventListener('input', () => { S.shown = 25; renderRows() }))
    $('fClear').onclick = () => { $('fSearch').value = ''; $('fZone').value = ''; $('fOutcome').value = ''; $('fDelayed').checked = false; S.shown = 25; renderRows() }
    $('more').onclick = () => { S.shown += 25; renderRows() }
    $('copyCsv').onclick = () => {
      const rows = [['Night', 'Time', 'ID', 'Incident', 'Location', 'Level', 'Response (s)', 'Status', 'Reporter'], ...filtered().map((r) => { const st = status(r), n = nightOf(r.when); return [`${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`, hm(r.when), r.id, HARMS[r.harm], ZONES[r.zone].name, ZONES[r.zone].level, r.resp ?? '', st.s, st.rep] })]
      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
      navigator.clipboard.writeText(csv).then(() => toast(`${rows.length - 1} records copied as CSV. Paste them into a spreadsheet.`), () => toast('The browser blocked copying.'))
    }
  }
  const status = (r) => r.outcome === 'Unresolved' ? { s: 'Unresolved', rep: 'No confirmation', sc: 'bad', rc: 'muted' }
    : { s: 'Closed', rep: r.outcome, sc: '', rc: r.outcome === 'Confirmed safe' ? 'ok' : 'muted' }
  function filtered() {
    const q = $('fSearch').value.trim().toLowerCase(), z = $('fZone').value, o = $('fOutcome').value, d = $('fDelayed').checked
    return records().slice().sort((a, b) => b.when - a.when).filter((r) => (!z || r.zone === z) && (!o || (o === '__closed' ? r.outcome !== 'Unresolved' : r.outcome === o)) && (!d || isLate(r)) &&
      (!q || `${r.id} ${HARMS[r.harm]} ${ZONES[r.zone].name}`.toLowerCase().includes(q)))
  }
  function renderRows() {
    const list = filtered(), show = list.slice(0, S.shown)
    const any = $('fSearch').value || $('fZone').value || $('fOutcome').value || $('fDelayed').checked
    $('fClear').hidden = !any
    $('fCount').textContent = `${list.length} of ${records().length} records`
    $('more').hidden = list.length <= S.shown
    $('rows').innerHTML = show.map((r) => {
      const st = status(r)
      return `<tr class="rec" data-id="${r.id}" tabindex="0" aria-expanded="false"><td>${dfmt(nightOf(r.when))}</td><td>${hm(r.when)}</td><td class="muted">${r.id}</td><td>${esc(HARMS[r.harm])}</td><td>${esc(ZONES[r.zone].name)} <span class="muted">· ${ZONES[r.zone].level}</span></td><td class="r ${isLate(r) ? 'late' : ''}">${r.resp != null ? mmss(r.resp) : '—'}</td><td class="${st.sc}">${st.s}</td><td class="${st.rc}">${st.rep}</td></tr>`
    }).join('') || `<tr><td colspan="8" class="muted">No records match these filters.</td></tr>`
    $('rows').querySelectorAll('tr.rec').forEach((tr) => {
      const open = () => {
        const nx = tr.nextElementSibling
        if (nx && nx.classList.contains('drill')) { nx.remove(); tr.setAttribute('aria-expanded', 'false'); return }
        const r = records().find((x) => x.id === tr.dataset.id), who = RESPONDERS[parseInt(r.id.slice(2)) % RESPONDERS.length], t0 = r.when.getTime(), t = (s) => hm(new Date(t0 + s * 1000))
        const steps = r.resp != null ? `<div><span>Received</span>${t(0)}</div><div><span>${who} sent</span>${t(Math.min(35, r.resp - 20))}</div><div><span>Reached her</span>${t(r.resp)} (${mmss(r.resp)})</div><div><span>Reporter</span>${status(r).rep}</div>` : `<div><span>Received</span>${t(0)}</div><div><span>Responder</span>none sent</div><div><span>Reporter</span>no confirmation</div>`
        tr.insertAdjacentHTML('afterend', `<tr class="drill"><td colspan="8"><div class="drill-tl">${steps}</div></td></tr>`); tr.setAttribute('aria-expanded', 'true')
      }
      tr.onclick = open; tr.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } }
    })
  }

  document.addEventListener('click', (e) => { if (S.swOpen && !e.target.closest('#swMenu, #swMore')) { S.swOpen = false; renderSwitcher() } })

  // ================= start mid-shift =================
  OPEN_AT_START.forEach((o) => add(o, o.ago))
  S.sel = (active()[0] || {}).id || null
  try { if (!location.hash) history.replaceState(null, '', '#live') } catch (e) {}
  route()
}
