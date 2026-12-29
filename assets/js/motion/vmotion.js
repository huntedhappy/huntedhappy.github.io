// vMotion: 켜 둔 채 메모리를 복사하고, 바뀐 곳만 다시 보내고, 잠깐 멈춰 CPU 상태를 넘깁니다.
start("vmotion", {
  at: [0, 2.4, 8.4, 13.2, 16.8, 21.6],
  draw(K) {
    const COPY = 2.4, STOP = 13.2, RUN = 16.8, BEAT = 1.2, TRIP = 1.15, LIFT = 1.75
    let A, B, plan
    const layout = () => {
      A = K.cloud("va"); B = K.cloud("vb")
      const w = K.G.vm.va[3]
      plan = A.map((p) => {
        const id = p.id, r = rnd(id + 900), q = { send: COPY + 0.5 + (p.l + 0.72 * (0.5 - p.dx / w) + 0.28 * rnd(id)) / 5 * 4.2, dirty: 1e9, again: 1e9 }
        // 복사한 뒤에 바뀌는 곳: 처음에 많이, 다음에 조금, 마지막에 아주 조금 남습니다.
        if (r < 0.085) { q.dirty = Math.max(q.send + TRIP + 0.2, 5 + r * 37); q.again = 8.8 + rnd(id + 7) * 1.1 }
        else if (r < 0.115) { q.dirty = 9.2 + rnd(id + 7); q.again = 10.9 + rnd(id + 3) * 0.6 }
        else if (r < 0.125) { q.dirty = 11.5 + rnd(id + 7) * 0.8; q.again = STOP + 0.4 + rnd(id + 3) * 0.3 }
        return q
      })
      const out = K.wide ? 1 : 1.24, side = K.wide ? 0 : 0.68, [ax, y, z, , h, d] = K.G.vm.va
      K.put("va", K.project([ax * out, y + h / 2, z - d / 2]), -10, true); K.put("vb", K.project([-ax * out, y + h / 2, z - d / 2]), -10, true)
      K.below("ha", 0, 6, -side); K.below("hb", 1, 6, side)
      const s = K.top(2)
      if (K.wide) K.put("st", K.project([0, 0, s.front + 0.15]), 10); else K.put("st", K.project([0, s.y, s.back]), -6, true)
      K.put("net", K.arc(A, B, { dy: h / 2 }, { dy: h / 2 }, LIFT, 0.5), -14, true)
    }
    const frame = (t) => {
      const stop = t >= STOP && t < RUN, moved = t >= RUN, gone = ramp(t, RUN, RUN + 0.9), hold = ramp(t, STOP, STOP + 0.25) * (1 - gone), live = ramp(t, RUN - 0.2, RUN + 0.5)
      const net = ramp(t, COPY, COPY + 0.6) * (1 - ramp(t, RUN - 0.6, RUN)), size = K.size()
      K.photo("on", K.box("va"), (1 - 0.35 * hold) * (1 - gone)); K.photo("on", K.box("vb"), ramp(t, COPY, COPY + 0.7) * (0.55 + 0.45 * live))
      K.glow(0, "blue", (1 - hold) * (1 - gone)); K.glow(0, "hot", hold * 0.8); K.glow(1, "blue", 0.35 * ramp(t, COPY, COPY + 4) + 0.65 * live)
      const u = moved ? "ub" : "ua", d = moved ? "db" : "da"
      K.wire(u, stop ? "hot" : "blue", stop ? 0.55 : 0.8); K.wire(d, "blue", stop ? 0.2 : 0.55)
      K.trail(A, B, LIFT, net)
      A.forEach((p, i) => {
        const q = plan[i], spark = 0.7 + 0.3 * Math.sin(t * (1.5 + 2.5 * rnd(p.id + 40)) + p.id), changed = t >= q.dirty && t < q.again
        K.dot(changed ? "hot" : "blue", p.p, size * (changed ? 1.55 + 0.9 * (1 - ramp(t, q.dirty, q.dirty + 0.4)) : 1), (1 - gone) * (changed ? 1 : (1 - 0.55 * hold) * (hold ? 0.85 : spark)))
        const here = ramp(t, q.send + TRIP - 0.1, q.send + TRIP + 0.25), old = t >= q.dirty && t < q.again + TRIP
        K.dot("blue", B[i].p, size, here * (old ? 0.12 : 0.6 + 0.4 * live * spark))
        for (const [s, kind, r] of [[q.send, "blue", 1.15], [q.again, "hot", 1.7]]) {
          const v = (t - s) / TRIP
          if (v > 0 && v < 1.06) for (let k = 0; k < 4; k++) { const e = smooth(v - k * 0.022); if (e > 0 && e < 1) K.dot(kind, K.arc(A, B, p, p, LIFT, e), size * r * (1 - k * 0.14), 0.95 - k * 0.26) }
        }
      })
      // CPU 상태
      const c = (t - STOP - 1.1) / 1.7, tip = { dy: A.h / 2 }
      if (c > -0.25 && c < 1.15) {
        const e = smooth(c), a = ramp(c, -0.25, 0) * (1 - ramp(c, 1, 1.15)), q = K.arc(A, B, tip, tip, LIFT, e)
        for (let k = 6; k >= 0; k--) { const w = e - k * 0.018; if (w >= 0) K.dot("hot", K.arc(A, B, tip, tip, LIFT, w), K.unit * (0.42 - k * 0.04), a * (1 - k * 0.14)) }
        K.flush(); K.halo("CPU 상태", [q[0], q[1] + K.unit * 0.42 + 12], "hot", a)
      }
      const beat = (t % BEAT) / BEAT
      if (!stop) { beat < 0.5 ? K.pulse(u, "blue", beat * 2) : K.pulse(u, "blue", beat * 2 - 1, true); K.pulse(d, "blue", beat, true, 0.11) }
      K.flush()
      K.replies(t, "192.0.2.15", (s) => s >= STOP && s < RUN)
      K.text("va", stop ? "잠깐 멈춤" : "실행 중", stop ? "hot" : ""); K.text("vb", moved ? "실행 중" : "받는 중")
      K.show("va", 1 - gone); K.show("vb", ramp(t, COPY, COPY + 0.7)); K.show("net", net)
    }
    return { layout, frame }
  },
})
