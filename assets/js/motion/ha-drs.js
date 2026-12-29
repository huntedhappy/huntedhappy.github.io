// HA와 DRS: 멈춘 서버의 가상 머신을 디스크에서 새로 켜고, 부하가 몰리면 켜 둔 채 옮깁니다.
start("ha-drs", {
  at: [0, 4.8, 10.8, 16.8, 21.6, 28.8],
  draw(K) {
    const DEAD = 5.4, BOOT = 11.2, UP = 15.6, BUSY = 17.2, MOVE = 22.2, DONE = 26.8, BEAT = 1.2
    const HOST = ["ha", "hb", "hc"], WIRE = ["na", "nb", "nc"], DISK = ["da", "db", "dc"], STORE = 3
    // 케이블을 피해 이름표를 옆으로 옮긴 거리
    const side = (i) => (K.wide ? [0, -0.42, 0.12] : [-0.1, -0.24, 0.05])[i]
    const name = (k, vm, i) => (K.wide ? K.above(k, vm, -8, { c1: -0.034 * K.W, b2: 4 }[vm] || 0) : K.onLid(k, vm, i, K.W < 320 ? -20 : -17, K.W < 320 ? { b1: -3, b2: 0, c1: 2, c2: 5 }[vm] || 0 : 0))
    const layout = () => {
      HOST.forEach((k, i) => K.below(k, i, 4, side(i)))
      K.title("hb", K.W < 420 ? "ESX 2" : "ESX 2 (대표)") // 좁으면 케이블 사이에 들어가지 않습니다. 대표라는 설명은 첫 단계 글에 있습니다.
      name("v2", "b1", 1); name("v3", "c1", 2)
      const s = K.top(STORE), [, , z, w] = K.G.ports
      K.put("st", K.project([0, s.y, s.back]), -6, true)
      if (K.wide) K.put("net", K.project([w / 2 + 1.55, 0.2, z]), -8); else K.put("net", K.project([0, 0.45, z]), -9)
    }
    // 부하(%): 설명을 돕는 예시 값입니다.
    const load = (t) => [
      t < DEAD ? 32 : 0,
      45 + 27 * ramp(t, UP - 1, UP + 0.4) + 21 * ramp(t, BUSY, BUSY + 1.6) - 41 * ramp(t, DONE, DONE + 0.8),
      22 + 27 * ramp(t, DONE, DONE + 0.8),
    ]
    const frame = (t) => {
      const dead = ramp(t, DEAD, DEAD + 0.35), off = 1 - ramp(t, DEAD, DEAD + 0.7), up = ramp(t, UP - 0.2, UP + 0.4), hot = ramp(t, BUSY, BUSY + 1.6) * (1 - ramp(t, DONE, DONE + 0.8)), left = ramp(t, DONE, DONE + 0.8), cpu = load(t)
      K.photo("down", K.server(0), dead)
      K.glow(0, "blue", off * 0.8); K.glow(1, "blue", 0.9 * (1 - hot)); K.glow(1, "hot", hot); K.glow(2, "blue", 0.5 + 0.4 * left)
      WIRE.forEach((n, i) => K.wire(n, i || t < DEAD ? "blue" : "hot", i ? 0.6 : t < DEAD ? 0.6 : 0.35 * (1 - ramp(t, BOOT - 0.6, BOOT)) ))
      DISK.forEach((n, i) => K.wire(n, "blue", i ? 0.5 : 0.5 * off))

      // VM 1은 ESX 1에서 꺼진 뒤 ESX 2에서 켜지고, 마지막에 ESX 3으로 갑니다.
      const store = K.lid(STORE), a1 = K.cloud("a1"), b2 = K.cloud("b2"), c2 = K.cloud("c2")
      K.vm("a1", t, { a: off, fill: (p) => clamp(1 - dead * 1.4 * rnd(p.id)) })
      K.vm("b1", t, { kind: (p) => (rnd(p.id + 70) < hot * 0.45 ? "hot" : "blue") })
      K.vm("c1", t)
      const boot = K.flow(store, b2, t, BOOT + 0.3, 2.6, 1.15, "blue", 0.5)
      if (t > BOOT) K.vm("b2", t, { plate: ramp(t, BOOT, BOOT + 0.6) * (1 - left), a: 1 - left, fill: (p) => boot(p) * (0.55 + 0.45 * up), kind: (p) => (rnd(p.id + 170) < hot * 0.45 ? "hot" : "blue") })
      if (t > MOVE - 0.2) {
        K.trail(b2, c2, 1.1, ramp(t, MOVE - 0.2, MOVE + 0.3) * (1 - left))
        const go = K.flow(b2, c2, t, MOVE + 0.2, 2.9, 1.15, "blue", 1.1)
        K.vm("c2", t, { plate: ramp(t, MOVE - 0.2, MOVE + 0.4), fill: (p) => go(p) * (0.55 + 0.45 * left) })
      }

      // 살아 있다는 신호: ESX 1과 ESX 3이 대표 서버 ESX 2로 1초마다 보냅니다.
      const b = (t % BEAT) / BEAT
      for (const i of [0, 2]) if (i || t < DEAD) { K.pulse(WIRE[i], "blue", b * 2, true, 0.12); K.pulse("nb", "blue", b * 2 - 1, false, 0.12) }
      DISK.forEach((n, i) => { if (i || t < DEAD) K.pulse(n, "blue", ((t + i * 0.4) % 1.8) / 1.8, i % 2 === 0, 0.1) })
      // 답이 없는 ESX 1을 다시 확인합니다.
      for (const s of [6.6, 7.8, 9]) { K.pulse("nb", "hot", (t - s) / 0.5, true, 0.15); K.pulse("na", "hot", (t - s - 0.5) / 0.6, false, 0.15) }
      K.flush()

      const moving = t >= MOVE && t < DONE, at = t < BOOT ? "a1" : t < DONE ? "b2" : "c2"
      name("v1", at, "abc".indexOf(at[0]))
      K.text("v1", t < DEAD ? "실행 중" : t < BOOT ? "꺼짐" : t < UP ? "켜는 중" : moving ? "옮기는 중" : "실행 중", t >= DEAD && t < UP ? "hot" : "")
      HOST.forEach((k, i) => {
        const v = Math.round(cpu[i]), bad = !i && t >= DEAD
        K.text(k, bad ? (t < 10.2 ? "신호 없음" : "고장") : `${K.W < 420 ? "" : "부하 "}${v}%`, bad || v > 80 ? "hot" : "")
        gauge(k, bad ? 0 : v / 100)
      })
    }
    // 이름표 아래의 부하 막대
    const gauge = (k, v) => {
      const i = HOST.indexOf(k), top = K.top(i), p = K.project([top.x + side(i), 0, top.front + 0.35]), w = K.W < 420 ? 36 : K.wide ? 64 : 50, y = p[1] + (K.wide ? 47 : 43), g = K.g
      K.over(true); g.globalAlpha = 1; g.lineCap = "round"; g.lineWidth = K.wide ? 5 : 4
      for (const [u, c] of [[1, K.dark ? "#ffffff26" : "#0f233820"], [v, v > 0.8 ? K.color.hot : K.color.blue]]) if (u > 0.01) { g.strokeStyle = c; g.beginPath(); g.moveTo(p[0] - w / 2, y); g.lineTo(p[0] - w / 2 + w * u, y); g.stroke() }
      K.over(false)
    }
    return { layout, frame }
  },
})
