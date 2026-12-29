// 구조 그림의 선을 따라 흐르는 빛과 가상 머신의 반짝임. 자리는 data/structure.json에서 옵니다.
// 화면에 들어오면 세 번 흐르고 멈춥니다. 방향은 이름표의 화살표에도 있어 움직임 줄이기에서는 그리지 않습니다.
const ROUND = 3.2, TIMES = 3, COLOR = { light: "#1668d6", dark: "#6bb8ff" }

function run(canvas) {
  const { lines, vms, u } = JSON.parse(canvas.dataset.geo), g = canvas.getContext("2d")
  let id = 0, from = 0, W = 0, H = 0
  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight
    const d = Math.min(2, devicePixelRatio || 1); canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0)
  }
  const dot = (x, y, r, a) => { g.globalAlpha = a; g.beginPath(); g.arc(x * W, y * H, r, 0, 7); g.fill() }
  const pulse = (p, v, back, r, a) => {
    for (let k = 0; k < 9; k++) {
      const w = v - k * 0.014; if (w <= 0 || w >= 1) continue
      const s = (back ? 1 - w : w) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(s)), f = s - i, [x, y, on] = p[i], q = p[i + 1]
      if (on && q[2]) dot(x + (q[0] - x) * f, y + (q[1] - y) * f, r * (1 - k * 0.07), a * (1 - k / 9))
    }
  }
  const frame = (now) => {
    const t = (now - from) / 1000, end = ROUND * TIMES, dark = document.documentElement.classList.contains("dark")
    g.clearRect(0, 0, W, H)
    if (t >= end) { id = 0; return }
    const r = Math.max(2.4, u * W * 0.1), out = Math.min(1, t, end - t)
    g.fillStyle = COLOR[dark ? "dark" : "light"]
    lines.forEach(({ d, p }, i) => {
      const v = ((t / ROUND) % 1) * 1.5 - (i % 3) * 0.12
      if (d === 2) { pulse(p, v * 1.8, false, r, out); pulse(p, v * 1.8 - 1.1, true, r, out) } else pulse(p, v, d < 0, r, out)
    })
    vms.forEach((c, n) => c.forEach(([x, y], i) => { const s = Math.sin(t * 2.2 + i * 2.4 + n); if (s > 0) dot(x, y, r * 0.55, s * 0.75 * out) }))
    id = requestAnimationFrame(frame)
  }
  const play = () => { cancelAnimationFrame(id); fit(); from = performance.now(); id = requestAnimationFrame(frame) }
  const stop = () => { cancelAnimationFrame(id); id = 0; g.clearRect(0, 0, W, H) }
  new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop()), { threshold: 0.25 }).observe(canvas)
  new ResizeObserver(() => { if (id) fit() }).observe(canvas)
}
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll(".s3 canvas").forEach(run)
