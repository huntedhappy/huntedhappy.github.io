// Distributed Firewall: 가상 머신 바로 앞의 방화벽이 열어 둔 통신만 통과시키고, 옮겨 가도 따라갑니다.
start("distributed-firewall", {
  at: [0, 4.2, 9.6, 16.2, 24],
  draw(K) {
    const RULE = 0.6, OPEN = 4.6, HIT = 10, TRY = 11.6, MOVE = 16.8, DONE = 20.4, AGAIN = 21
    const layout = () => {
      K.above("w1", "a1", -6); K.above("db", "b2", -6)
      const side = K.wide ? 0 : 0.75
      K.below("ha", 0, 6, -side); K.below("hb", 1, 6, side)
      const [, y, z, , h, d] = K.G.ports
      if (K.wide) K.put("net", K.project([0, y + h, z - d / 2]), -6, true); else K.put("net", K.project([0.4, y, z + d / 2 + 0.1]), 1)
    }
    // 방화벽 유리판의 네 모서리와 점
    const quad = ([x, y, z, w, h]) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + (a * w) / 2, y + (b * h) / 2, z])
    const pane = (g3, kind, a, flash = 0) => {
      if (a < 0.01) return
      const g = K.g, q = quad(g3).map(K.project)
      g.beginPath(); q.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath()
      g.globalAlpha = a * (K.dark ? 0.1 : 0.12) + flash * 0.28; g.fillStyle = K.color[kind]; g.fill()
      g.globalAlpha = a * (0.75 + 0.25 * flash); g.strokeStyle = K.color[kind]; g.lineWidth = Math.max(1.25, K.unit * (0.03 + 0.03 * flash)); g.stroke()
    }
    const curve = (a, b, c, d, u) => { const v = 1 - u; return K.project([0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i])) }
    // 웹 1에서 나와 방화벽을 지나고, 스위치를 거쳐 DB 앞의 방화벽을 지나는 통신
    const pass = (t, from, to) => {
      const A = K.G.vm.a1, B = K.G.vm.b2, ga = K.G.gate.ga1, gb = K.G.gate.gb2, [px, py, pz, , ph, pd] = K.G.ports, P = [px, py + ph + 0.25, pz + pd / 2], TRIP = 2
      for (let k = Math.max(0, Math.floor((t - from - TRIP) / 0.022)); from + k * 0.022 < Math.min(t, to); k++) {
        const u = (t - from - k * 0.022) / TRIP; if (u <= 0 || u >= 1) continue
        const ox = (rnd(k) - 0.5) * 0.9, oy = (rnd(k + 50) - 0.5) * 0.7, n = oy * 0.3, S = [P[0] + ox * 0.3, P[1] + n, P[2]]
        const p = u < 0.14 ? K.project([A[0] + ox, A[1] + oy, mix(A[2], ga[2], u / 0.14)]) : u > 0.86 ? K.project([B[0] + ox, B[1] + oy, mix(gb[2], B[2], (u - 0.86) / 0.14)])
          : u < 0.5 ? curve([ga[0] + ox, ga[1] + oy, ga[2]], [ga[0] + 0.7 + ox * 0.5, ga[1] + 0.3 + n, ga[2] + 1.7], [px - 2.6, P[1] + n, P[2] + 1.6], S, (u - 0.14) / 0.36)
          : curve(S, [px + 2.6, P[1] + n, P[2] + 1.6], [gb[0] - 0.7 + ox * 0.5, gb[1] + 0.3 + n, gb[2] + 1.7], [gb[0] + ox, gb[1] + oy, gb[2]], (u - 0.5) / 0.36)
        K.dot("blue", p, K.size() * 1.25, Math.min(1, u * 12, (1 - u) * 12))
      }
    }
    // 허용하지 않은 통신: 웹 1의 방화벽에 부딪혀 흩어집니다.
    const deny = (t, from, to) => {
      const A = K.G.vm.a1, w = K.G.gate.ga1
      for (let k = Math.max(0, Math.floor((t - from - 1.4) / 0.035)); from + k * 0.035 < Math.min(t, to); k++) {
        const s = t - from - k * 0.035, ox = (rnd(k) - 0.35) * 1.1, oy = (rnd(k + 50) - 0.5) * 0.8, z = mix(A[2] + 0.4, w[2] - 0.05, clamp(s / 0.35))
        if (s < 0.35) K.dot("hot", K.project([A[0] + ox * 0.8, A[1] + oy, z]), K.size() * 1.6)
        else if (s < 1.2) { const e = (s - 0.35) / 0.85, r = 1 - (1 - e) ** 2; K.dot("hot", K.project([A[0] + ox * (0.8 + r * 0.7), A[1] + oy * (1 + r * 0.9) - r * r * 0.35, w[2] - 0.05 - r * 0.55 * rnd(k + 9)]), K.size() * 1.4 * (1 - e * 0.5), 1 - e) }
      }
    }
    const frame = (t) => {
      const got = ramp(t, RULE + 1, RULE + 1.8), sick = ramp(t, HIT, HIT + 1.4), left = ramp(t, DONE, DONE + 0.8), moving = t >= MOVE, G = K.G
      K.glow(0, "blue", 0.75 - 0.35 * sick); K.glow(1, "blue", 0.55 + 0.25 * left)
      for (const n of ["ua", "ub"]) { K.wire(n, "blue", 0.35 + 0.45 * ramp(t, RULE - 0.4, RULE) * (1 - ramp(t, 3.4, 4.2))); for (let k = 0; k < 4; k++) K.pulse(n, "blue", (t - RULE - k * 0.6) / 0.9, false, 0.13) }
      for (const n of ["da", "db"]) K.wire(n, "blue", 0.35)

      const a2 = K.cloud("a2"), b1 = K.cloud("b1")
      K.vm("a1", t, { kind: (p) => (rnd(p.id + 20) < sick * 0.8 ? "hot" : "blue") })
      K.vm("b2", t)
      K.vm("a2", t, { a: 1 - left })
      if (moving) {
        K.trail(a2, b1, 1.3, ramp(t, MOVE, MOVE + 0.4) * (1 - left))
        const go = K.flow(a2, b1, t, MOVE + 0.3, 2, 1.1, "blue", 1.3)
        K.vm("b1", t, { plate: ramp(t, MOVE, MOVE + 0.6), fill: (p) => go(p) * (0.55 + 0.45 * left) })
      }
      K.flush()
      // 유리판은 규칙이 내려온 뒤에 켜집니다. 웹 2의 것은 가상 머신과 함께 옮겨 갑니다.
      const ok = t > OPEN + 0.4 && t < 9.4 ? 0.35 + 0.2 * Math.sin(t * 6) : 0, on = (from, to) => (t > from + 0.35 && t < to + 0.35 ? 0.6 + 0.4 * Math.sin(t * 9) : 0), hit = Math.max(on(TRY, 15.4), on(AGAIN, 23.2))
      const v = ramp(t, MOVE + 1.3, DONE - 0.2), at = G.gate.ga2.map((n, i) => mix(n, G.gate.gb1[i], v)); at[1] += Math.sin(v * Math.PI) * 1.5
      for (const [n, a] of [["ga1", 1], ["gb2", 1], ["ga2", 1 - ramp(t, MOVE + 1.2, MOVE + 1.5)], ["gb1", ramp(t, DONE - 0.4, DONE)]]) K.photo("on", quad(G.gate[n]), got * a * 0.55)
      pane(G.gate.ga1, hit ? "hot" : "blue", got, Math.max(ok, hit)); pane(G.gate.gb2, "blue", got, ok); pane(at, "blue", got)
      pass(t, OPEN, 8.2); deny(t, TRY, 15.4); deny(t, AGAIN, 23.2); K.flush()
      const w = G.gate.ga1; K.halo("차단", K.project([w[0], w[1] - w[4] / 2, w[2]]).map((n, i) => n + (i ? 16 : 0)), "hot", hit ? 1 : 0)

      K.screen(({ say, block }) => {
        const row = t >= TRY && t < 16 || t >= AGAIN ? 2 : t >= OPEN && t < 9.6 ? 1 : 0
        if (row) block(0.03, row === 1 ? 0.36 : 0.62, 0.97, row === 1 ? 0.6 : 0.86, row === 1 ? "#123a2c" : "#46300f")
        say("방화벽 규칙", 0.07, 0.2, "", 700)
        say("웹 → DB", 0.07, 0.48); say("허용", 0.93, 0.48, "green", 700, true); say("그 밖", 0.07, 0.74); say("차단", 0.93, 0.74, "hot", 700, true)
      })
      K.above("w2", t < DONE ? "a2" : "b1", -6)
      K.text("w1", t < HIT + 0.6 ? "실행 중" : "침입당함", t < HIT + 0.6 ? "" : "hot"); K.text("w2", moving && t < DONE ? "옮기는 중" : "실행 중")
    }
    return { layout, frame }
  },
})
