// 움직이는 그림의 공통 부분. 장면 파일(vmotion.js 등) 앞에 붙어 한 파일로 나갑니다.
// 화면은 재생 시각 t 하나로 정해지므로 멈춤, 단계 이동, 다시 보기가 서로 꼬이지 않습니다.
const clamp = (v) => Math.max(0, Math.min(1, v))
const smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v) }
const ramp = (t, from, to) => smooth((t - from) / (to - from))
const mix = (a, b, u) => a + (b - a) * u
// a초부터 b초까지 천천히 깜빡입니다.
const beat = (t, a, b) => (t > a && t < b ? 0.55 + 0.45 * Math.sin((t - a) * 5) : 0) * ramp(t, a, a + 0.3) * (1 - ramp(t, b - 0.3, b))
// 항상 같은 모양이 나오는 난수
const rnd = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }

const COLOR = {
  light: { blue: "#1668d6", hot: "#e67700", green: "#138a5b" },
  dark: { blue: "#5cb0ff", hot: "#ffab3d", green: "#4fdca0" },
}
// 빛점 한 개의 그림. 어두운 화면에서는 번지고, 밝은 화면에서는 또렷합니다.
const sprites = {}
function sprite(color, dark) {
  const key = color + dark
  if (sprites[key]) return sprites[key]
  const c = document.createElement("canvas"); c.width = c.height = 64
  const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  if (dark) { f.addColorStop(0, "#fff"); f.addColorStop(0.22, color); f.addColorStop(0.36, color + "66"); f.addColorStop(1, color + "00") }
  else { f.addColorStop(0, color); f.addColorStop(0.4, color); f.addColorStop(0.5, color + "40"); f.addColorStop(1, color + "00") }
  g.fillStyle = f; g.fillRect(0, 0, 64, 64)
  return (sprites[key] = c)
}

function kit(stage) {
  const geo = JSON.parse(stage.dataset.geo), canvas = stage.querySelector("canvas"), g = canvas.getContext("2d")
  const K = { g }, late = [], el = {}
  let G, W, H, dark, clouds, blend
  const $ = (k) => (el[k] ||= stage.querySelector(`[data-k="${k}"]`))

  K.fit = () => {
    K.wide = stage.clientWidth >= 560; G = K.G = geo[K.wide ? "wide" : "tall"]; W = K.W = stage.clientWidth; H = stage.clientHeight; clouds = {}
    const d = Math.min(2, devicePixelRatio || 1); canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0)
    K.unit = K.project([1, 1, 0])[0] - K.project([0, 1, 0])[0]
  }
  K.project = ([x, y, z]) => {
    const m = G.m, w = m[3] * x + m[7] * y + m[11] * z + m[15]
    return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * W, (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * H]
  }
  K.begin = () => {
    dark = K.dark = document.documentElement.classList.contains("dark"); K.color = COLOR[dark ? "dark" : "light"]
    g.globalAlpha = 1; g.clearRect(0, 0, W, H); K.over(false)
  }
  // 어두운 화면에서는 빛이 겹칠수록 밝아집니다. 글자나 화면을 그릴 때는 끕니다.
  K.over = (flat) => { g.globalCompositeOperation = blend = dark && !flat ? "lighter" : "source-over" }

  // 점. 주황과 초록은 파란 점에 묻히지 않게 flush 때 맨 나중에 그립니다.
  const stamp = (kind, p, r, a) => { g.globalAlpha = Math.min(1, a); g.drawImage(sprite(K.color[kind], dark), p[0] - r, p[1] - r, r * 2, r * 2) }
  K.dot = (kind, p, r, a = 1) => { if (a > 0.01) kind !== "blue" && blend === "lighter" ? late.push([kind, p, r, a]) : stamp(kind, p, r, a) }
  K.flush = () => { K.over(true); for (const d of late.splice(0)) stamp(...d); K.over(false) }

  // 다른 상태의 사진(on, down)을 정한 모양만큼만 덧그립니다.
  K.photo = (variant, pts, a) => {
    if (a < 0.01) return
    const img = stage.querySelector(`.mo-i.${K.wide ? "wide" : "tall"}.${dark ? "dark" : "light"}.${variant}`)
    if (!img?.complete || !img.naturalWidth) return
    K.over(true); g.save(); g.beginPath(); shape(pts.map(K.project), 3).forEach((q, i) => g[i ? "lineTo" : "moveTo"](q[0], q[1])); g.clip()
    g.globalAlpha = Math.min(1, a); g.drawImage(img, 0, 0, W, H); g.restore(); K.over(false)
  }
  // 점들을 감싸는 볼록한 모양을 조금 넓힌 것
  const shape = (pts, pad) => {
    const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p) } h.pop(); return h }
    const h = [...half(s), ...half([...s].reverse())], cx = h.reduce((n, p) => n + p[0], 0) / h.length, cy = h.reduce((n, p) => n + p[1], 0) / h.length
    return h.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy) || 1; return [x + ((x - cx) / l) * pad, y + ((y - cy) / l) * pad] })
  }
  const corners = ([x, y, z, w, h, d]) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [x + (a * w) / 2, y + (b * h) / 2, z + (c * d) / 2])))
  K.box = (name) => corners(G.vm[name])
  K.server = (i) => { const [x, y, z, w, h, d] = G.unit[i]; return corners([x, y + h / 2, z + 0.1, w, h, d + 0.4]) }
  K.top = (i) => { const [x, y, z, , h, d] = G.unit[i]; return { x, y: y + h, z, front: z + d / 2, back: z - d / 2 } }

  // 가상 머신 한 대의 메모리. 유리판 다섯 장(스냅샷은 카드 한 장) 위의 빛점입니다.
  K.cloud = (name) => {
    if (clouds[name]) return clouds[name]
    const [x, y, z, w, h, d, round] = G.vm[name], gap = K.wide ? 0.232 : 0.272, n = (len) => Math.max(3, Math.round((len - 0.3) / gap) + 1), at = (i, c, len) => (i / (c - 1) - 0.5) * (len - 0.3)
    const pts = [], nx = n(w), push = (dx, dy, dz, l) => { const id = pts.length; pts.push({ id, l, dx, dy, dz, order: (l + 0.75 * rnd(id) + 0.2) / 5, p: K.project([x + dx, y + dy, z + dz]) }) }
    // 볼륨은 둥근 원판 세 장(1), 작은 큐브는 점 세 겹(2)입니다.
    if (round) { for (let l = 0; l < 5; l += 2) for (let j = 0, nz = n(d); j < nz; j++) for (let i = 0; i < nx; i++) if (round > 1 || Math.hypot(at(i, nx, w), at(j, nz, d)) < w * 0.45) push(at(i, nx, w), (l / 4 - 0.5) * h * 0.73, at(j, nz, d), l) }
    else if (d) for (let l = 0; l < 5; l++) for (let j = 0, nz = n(d); j < nz; j++) for (let i = 0; i < nx; i++) push(at(i, nx, w), -h / 2 + (h * l) / 4 + 0.05, at(j, nz, d), l)
    else for (let j = 0, ny = n(h); j < ny; j++) for (let i = 0; i < nx; i++) push(at(i, nx, w), at(j, ny, h), 0.05, (j / ny) * 5)
    return (clouds[name] = Object.assign(pts, { c: [x, y, z], h, name }))
  }
  // 장비 덮개 위의 넓은 자리(디스크에서 읽어 올릴 때 출발점)
  K.lid = (i) => {
    const key = "lid" + i; if (clouds[key]) return clouds[key]
    const [x, y, z, w, h, d] = G.unit[i], pts = []
    for (let n = 0; n < 120; n++) { const dx = (rnd(n) - 0.5) * w * 0.7, dz = (rnd(n + 300) - 0.5) * d * 0.5; pts.push({ id: n, l: 0, dx, dy: 0, dz, order: rnd(n + 600), p: K.project([x + dx, y + h, z + dz]) }) }
    return (clouds[key] = Object.assign(pts, { c: [x, y + h, z], h: 0, name: key }))
  }
  K.size = () => K.unit * (K.wide ? 0.088 : 0.1) * (dark ? 1.35 : 1)
  // o: plate 유리판, a 전체 밝기, fill(점) 점마다 밝기, kind(점) 색, still 반짝이지 않음
  K.vm = (name, t, o = {}) => {
    const { a = 1, plate = a, fill, kind, still } = o
    K.photo("on", K.box(name), plate)
    if (a < 0.01) return
    const size = K.size() * (G.vm[name][5] ? 1 : 0.9)
    for (const p of K.cloud(name)) {
      const f = fill ? fill(p) : 1; if (f < 0.01) continue
      const k = kind ? kind(p) : "blue"
      K.dot(k, p.p, size * (k === "blue" ? 1 : 1.3), a * f * (still ? 0.6 : 0.7 + 0.3 * Math.sin(t * (1.5 + 2.5 * rnd(p.id + 40)) + p.id)))
    }
  }
  // 두 자리를 잇는 호. 가운데로 갈수록 한 가닥으로 모입니다.
  K.arc = (A, B, a, b, lift, u) => {
    const v = 1 - u, w = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u], top = Math.max(A.c[1] + A.h / 2, B.c[1] + B.h / 2) + lift + (a.dy || 0) * 0.22
    const on = (i, k) => w[0] * (A.c[i] + (a[k] || 0)) + w[1] * (mix(A.c[i], B.c[i], 0.25) + (a[k] || 0) * 0.15) + w[2] * (mix(A.c[i], B.c[i], 0.75) + (b[k] || 0) * 0.15) + w[3] * (B.c[i] + (b[k] || 0))
    return K.project([on(0, "dx"), w[0] * (A.c[1] + (a.dy || 0)) + (w[1] + w[2]) * top + w[3] * (B.c[1] + (b.dy || 0)), on(2, "dz")])
  }
  // A의 점들이 start부터 span 동안 차례로 떠나 trip 만에 B에 닿습니다. 도착한 만큼 채우는 함수를 돌려줍니다.
  K.flow = (A, B, t, start, span, trip = 1.15, kind = "blue", lift = 1.5) => {
    const many = Math.max(B.length, Math.min(A.length, B.length * 7)), size = K.size()
    if (t > start && t < start + span + trip) for (let i = 0; i < many; i++) {
      const b = B[i % B.length], a = A.length === B.length ? A[i] : A[Math.floor((i / many) * A.length)], u = (t - start - b.order * span) / trip
      if (u > 0 && u < 1.06) for (let k = 0; k < 4; k++) { const v = smooth(u - k * 0.022); if (v > 0 && v < 1) K.dot(kind, K.arc(A, B, a, b, lift, v), size * (dark ? 0.9 : 1.15) * (1 - k * 0.14), (dark ? 0.5 : 0.95) - k * (dark ? 0.13 : 0.26)) }
    }
    return (p) => ramp(t, start + p.order * span + trip - 0.1, start + p.order * span + trip + 0.25)
  }
  // 한 자리에서 다른 자리로 가는 작은 신호
  K.signal = (A, B, t, start, back) => {
    const u = (t - start) / 0.7
    if (u > 0 && u < 1.1) for (let k = 0; k < 7; k++) { const v = smooth(u - k * 0.03); if (v > 0 && v < 1) K.dot("green", K.arc(A, B, { dy: A.h / 2 }, { dy: B.h / 2 }, 0.55, back ? 1 - v : v), K.unit * 0.16 * (1 - k * 0.1), 1 - k * 0.13) }
  }
  // 큐브 둘레의 초록 빛
  K.aura = (name, a) => {
    if (a < 0.01) return
    const [x, y, z, w] = G.vm[name], p = K.project([x, y, z]), r = K.unit * w * 1.05, f = g.createRadialGradient(p[0], p[1], r * 0.45, p[0], p[1], r * 1.5)
    f.addColorStop(0, K.color.green + "90"); f.addColorStop(1, K.color.green + "00"); g.globalAlpha = a; g.fillStyle = f; g.fillRect(p[0] - r * 1.5, p[1] - r * 1.5, r * 3, r * 3)
  }
  // 빈 호 한 가닥
  K.trail = (A, B, lift, a) => {
    if (a < 0.01) return
    g.globalAlpha = a * (dark ? 0.35 : 0.28); g.strokeStyle = K.color.blue; g.lineWidth = 1.25; g.beginPath()
    for (let k = 0; k <= 40; k++) { const q = K.arc(A, B, { dy: A.h / 2 }, { dy: B.h / 2 }, lift, k / 40); g[k ? "lineTo" : "moveTo"](q[0], q[1]) } g.stroke()
  }

  // 케이블. 장비에 가려진 곳은 그리지 않습니다.
  K.wire = (name, kind, a) => {
    if (a < 0.01) return
    const path = G.cables[name]; g.globalAlpha = a; g.strokeStyle = K.color[kind]; g.lineWidth = Math.max(1.5, K.unit * 0.045); g.lineCap = "round"; g.beginPath()
    path.forEach((q, i) => { if (q[2]) g[i && path[i - 1][2] ? "lineTo" : "moveTo"](q[0] * W, q[1] * H) }); g.stroke()
  }
  K.pulse = (name, kind, u, back, r = 0.13, tail = 9) => {
    const path = G.cables[name]
    if (u > 0 && u < 1) for (let k = 0; k < tail; k++) {
      const x = (back ? 1 - u : u) + (back ? k : -k) * 0.012, q = path[Math.round(x * (path.length - 1))]
      if (x >= 0 && x <= 1 && q && q[2]) K.dot(kind, [q[0] * W, q[1] * H], K.unit * r * (1 - k * 0.07), 1 - k / (tail + 1))
    }
  }
  // 서버 덮개에 비치는 빛
  K.glow = (i, kind, a) => {
    if (a < 0.01) return
    const [x, y, z, w, h, d] = G.unit[i], c = K.project([x, y + h, z + d * 0.14]), r = K.unit * Math.min(1.55, w * 0.42), color = K.color[kind]
    g.save(); g.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([m, n], k) => { const q = K.project([x + (m * w) / 2, y + h, z + (n * d) / 2]); g[k ? "lineTo" : "moveTo"](q[0], q[1]) }); g.clip()
    g.translate(c[0], c[1]); g.scale(1, 0.62); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, color + "b0"); f.addColorStop(0.45, color + "50"); f.addColorStop(1, color + "00")
    g.globalAlpha = Math.min(1, a); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); g.restore()
  }

  // 이름표(HTML)와 캔버스 글자
  K.put = (k, p, dy = 0, up) => { const e = $(k); if (!e) return; e.style.left = p[0] + "px"; e.style.top = p[1] + dy + "px"; e.classList.toggle("up", !!up) }
  K.above = (k, name, dy = -8, dx = 0) => { const [x, y, z, , h, d] = G.vm[name]; const p = K.project([x, y + h / 2, z - d / 2]); K.put(k, [p[0] + dx, Math.max(p[1] + dy, 40)], 0, true) }
  // 좁은 화면에서 가상 머신 이름을 구름 아래 덮개 위에 놓습니다.
  K.onLid = (k, name, i, dy = 0, dx = 0) => { const [x, , z, , , d] = G.vm[name], p = K.project([x, K.top(i).y, z + d / 2 + 0.1]); K.put(k, [p[0] + dx, p[1]], dy) }
  K.below = (k, i, dy = 6, dx = 0) => { const [x, , z, , , d] = G.unit[i]; K.put(k, K.project([x + dx, 0, z + d / 2 + 0.35]), dy) }
  K.text = (k, v, tone = "") => { const e = $(k).lastElementChild; if (e.textContent !== v) e.textContent = v; if (e.dataset.tone !== tone) e.dataset.tone = tone }
  K.title = (k, v) => { $(k).firstChild.data = v }
  K.show = (k, a) => { $(k).style.opacity = a }
  const font = (px, w = 600) => `${w} ${px}px ${getComputedStyle(stage).fontFamily}`
  K.halo = (text, p, kind, a = 1) => {
    if (a < 0.01) return
    K.over(true); g.globalAlpha = a; g.textAlign = "center"; g.font = font(K.wide ? 14 : 12, 700); g.lineWidth = 4; g.lineJoin = "round"
    g.strokeStyle = dark ? "#0d131a" : "#f2f5f8"; g.fillStyle = dark ? { hot: "#ffc577", green: "#7eeabb", blue: "#a9d4ff" }[kind] : { hot: "#a85200", green: "#0c6b45", blue: "#0f56b3" }[kind]
    g.strokeText(text, p[0], p[1]); g.fillText(text, p[0], p[1]); K.over(false)
  }
  // 노트북 화면. at(u, v)는 화면 안의 자리입니다(왼쪽 위 0, 오른쪽 아래 1).
  K.screen = (draw) => {
    const [A, B, C, D] = G.screen, at = (u, v) => K.project([0, 1, 2].map((i) => mix(mix(A[i], B[i], u), mix(D[i], C[i], u), v)))
    const px = Math.max(K.wide ? 11 : 10, K.unit * 0.27), tone = { "": "#e8f1fb", hot: "#ffb95c", green: "#6fdca4", mute: "#8fa3b8", blue: "#7cc0ff" }
    K.over(true); g.globalAlpha = 1; g.textBaseline = "middle"
    draw({
      at,
      say: (s, u, v, k = "", w = 600, right) => { const p = at(u, v); g.globalAlpha = 1; g.textAlign = right ? "right" : "left"; g.font = font(px, w); g.fillStyle = tone[k]; g.fillText(s, p[0], p[1]) },
      // 터미널 글자. 좁은 화면에서도 20자가 한 줄에 들어갑니다.
      type: (s, u, v, k = "") => { const p = at(u, v), q = Math.min(px, ((at(1, v)[0] - at(0, v)[0]) * 0.9) / 12.2); g.globalAlpha = 1; g.textAlign = "left"; g.font = `600 ${q}px ui-monospace, Consolas, Menlo, monospace`; g.fillStyle = tone[k]; g.fillText(s, p[0], p[1]) },
      bar: (u, v0, v1, k = "blue", a = 1, w = 0.045) => { const p = at(u, v0), q = at(u, v1); g.globalAlpha = a; g.lineCap = "round"; g.lineWidth = Math.max(1.5, K.unit * w); g.strokeStyle = k === "blue" ? "#58a9ff" : tone[k]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke() },
      block: (u0, v0, u1, v1, color) => { g.globalAlpha = 1; g.fillStyle = color; g.beginPath(); [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { const q = at(u, v); g[i ? "lineTo" : "moveTo"](q[0], q[1]) }); g.fill() },
    })
    g.textBaseline = "alphabetic"; g.globalAlpha = 1; K.over(false)
  }
  // 사용자가 보는 응답 화면: 주소, 상태, 지난 6초의 응답
  K.replies = (t, ip, wait, note = wait(t) ? "잠깐 대기" : "") => K.screen(({ at, say, bar }) => {
    say(ip, 0.07, 0.2); say(note || "응답 정상", 0.07, 0.43, note ? "hot" : "green", 700)
    const SPAN = 6, STEP = 0.24
    for (let k = Math.ceil((t - SPAN) / STEP); k * STEP <= t; k++) { const u = 0.93 - ((t - k * STEP) / SPAN) * 0.86, w = wait(k * STEP); bar(u, 0.9, 0.9 - (w ? 0.02 : 0.1 + 0.2 * rnd(k + 500)), w ? "hot" : "blue", clamp((u - 0.07) / 0.12)) }
  })
  return K
}

const still = matchMedia("(prefers-reduced-motion: reduce)")
// scene: { at: 단계가 시작하는 초(마지막은 끝), draw(K) => { layout, frame(t) } }
function start(name, scene) {
  for (const fig of document.querySelectorAll(`[data-motion="${name}"]`)) {
    if (fig.classList.contains("on")) continue
    const stage = fig.querySelector(".mo-s"), { at } = scene, END = at.at(-1), K = kit(stage)
    const steps = [...fig.querySelectorAll("[data-step]")], notes = [...fig.querySelectorAll(".mo-c li")], play = fig.querySelector(".mo-p")
    fig.classList.add("on")
    const { layout, frame } = scene.draw(K)
    let t = 0, until = END, last = 0, raf = 0
    const show = () => {
      if (!K.G) return // 아직 크기를 재지 않았습니다.
      K.begin(); frame(t)
      const now = at.findLastIndex((s, i) => i < steps.length && t >= s)
      steps.forEach((b, i) => {
        if (i === now) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current")
        b.style.setProperty("--p", clamp((t - at[i]) / (at[i + 1] - at[i])))
        notes[i].classList.toggle("now", i === now)
      })
      const state = raf ? "멈춤" : t >= END - 0.01 ? "다시 보기" : "재생"
      play.hidden = still.matches
      if (play.ariaLabel !== state) { play.ariaLabel = play.title = state; play.dataset.s = raf ? "pause" : t >= END - 0.01 ? "again" : "play" }
    }
    const tick = (ms) => {
      t = Math.min(until, t + Math.min(0.1, Math.max(0, ms - last) / 1000)); last = ms
      raf = t < until ? requestAnimationFrame(tick) : 0
      show()
    }
    const run = (from, to) => {
      cancelAnimationFrame(raf); raf = 0; t = from; until = to
      if (still.matches) t = to
      else { last = performance.now(); raf = requestAnimationFrame(tick) }
      show()
    }
    steps.forEach((b, i) => b.addEventListener("click", () => { seen.disconnect(); run(at[i], i === steps.length - 1 ? END : at[i + 1] - 0.01) }))
    play.addEventListener("click", () => {
      seen.disconnect()
      if (raf) { cancelAnimationFrame(raf); raf = 0; show() } else run(t >= END - 0.01 ? 0 : t, END)
    })
    // 그림 아래 단계 막대까지 보이면 한 번 시작합니다.
    const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { seen.disconnect(); if (!still.matches) run(0, END) } }, { threshold: 1 })
    new ResizeObserver(() => { K.fit(); layout(); show() }).observe(stage)
    new MutationObserver(show).observe(document.documentElement, { attributeFilter: ["class"] })
    stage.querySelectorAll("img").forEach((i) => i.addEventListener("load", () => K.G && show()))
    seen.observe(fig.querySelector(".mo-b"))
    fig.seek = (v) => { seen.disconnect(); cancelAnimationFrame(raf); raf = 0; t = v; show() }
  }
}
