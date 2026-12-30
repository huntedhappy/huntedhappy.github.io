// Kasten: 앱을 찾아 스냅샷을 남기고, 클러스터 밖으로 내보낸 뒤, 클러스터를 잃으면 다른 클러스터에서 되살립니다.
start("kasten", {
  at: [0, 5.8, 11, 18.4, 24, 32],
  draw(K) {
    const FIND = [0.9, 1.5, 2.1, 3.0], TAKE = [6.2, 7.7, 9.2], SEND = [11.5, 13.3, 15.1], LOCK = 16.6, HIT = 19, PULL = 24.5, VOL = 25.2, POD = [27.3, 27.7, 28.1], LIVE = 30
    const A = { pod: ["pa1", "pa2", "pa3"], unit: [0, 1] }, B = { pod: ["pb1", "pb2", "pb3"], unit: [2, 3] }
    const layout = () => {
      const [rx, ry, rz, , rh, rd] = K.G.room, out = K.wide ? 0 : 1.05, top = (k, i, name) => { const [x, y, z, , h, d] = K.G.vm[name], u = K.G.unit[i][0]; K.put(k, K.project([u + Math.sign(u) * out, y + h / 2, z - d / 2]), -8, true) }
      K.put("vt", K.project([rx, ry + rh, rz - rd / 2]), -8, true)
      top("sa", 1, "va"); top("sb", 3, "vb")
      if (K.wide) { K.above("ka", "ka", -5); K.above("kb", "kb", -5) } else { K.onLid("ka", "ka", 0, -5); K.onLid("kb", "kb", 2, -5) }
      K.below("ha", 0, 6, K.wide ? -0.7 : -0.45); K.below("hb", 2, 6, K.wide ? 0.7 : 0.45)
    }
    // Kasten 큐브에서 나가는 작은 신호
    const signal = (from, to, t, start, back) => {
      const u = (t - start) / 0.7
      if (u > 0 && u < 1.1) for (let k = 0; k < 7; k++) { const v = smooth(u - k * 0.03); if (v > 0 && v < 1) K.dot("green", K.arc(from, to, { dy: from.h / 2 }, { dy: to.h / 2 }, 0.55, back ? 1 - v : v), K.unit * 0.16 * (1 - k * 0.1), 1 - k * 0.13) }
    }
    const halo = (name, a) => { // 큐브 둘레의 초록 테두리
      if (a < 0.01) return
      const [x, y, z, w] = K.G.vm[name], p = K.project([x, y, z]), g = K.g, r = K.unit * w * 1.05, f = g.createRadialGradient(p[0], p[1], r * 0.45, p[0], p[1], r * 1.5)
      f.addColorStop(0, K.color.green + "90"); f.addColorStop(1, K.color.green + "00"); g.globalAlpha = a; g.fillStyle = f; g.fillRect(p[0] - r * 1.5, p[1] - r * 1.5, r * 3, r * 3)
    }
    const beat = (t, a, b) => (t > a && t < b ? 0.55 + 0.45 * Math.sin((t - a) * 5) : 0) * ramp(t, a, a + 0.3) * (1 - ramp(t, b - 0.3, b))
    const frame = (t) => {
      const down = ramp(t, HIT, HIT + 1.1), lost = ramp(t, HIT + 0.9, HIT + 2.6), live = ramp(t, LIVE - 0.4, LIVE + 0.4), c = K.cloud, ka = c("ka"), kb = c("kb"), va = c("va"), vb = c("vb")
      const sent = SEND.filter((s) => t > s + 1.9).length, taken = TAKE.filter((s) => t > s + 0.9).length

      // 불이 꺼진 장비
      if (down) { for (const i of A.unit) K.photo("down", K.server(i), down); K.photo("down", K.box("ka"), down) }
      K.glow(0, "blue", 0.7 * (1 - down)); K.glow(1, "blue", 0.5 * (1 - down)); K.glow(2, "blue", 0.8 * live); K.glow(3, "blue", 0.5 * ramp(t, VOL + 1, VOL + 2))
      for (const i of A.unit) K.glow(i, "hot", 0.75 * ramp(t, HIT - 0.2, HIT + 0.5) * (1 - lost))
      K.glow(4, "green", 0.8 * ramp(t, LOCK, LOCK + 0.8))
      K.wire("ua", "blue", 0.45 * (1 - down)); K.wire("da", "blue", 0.55 * (1 - down)); K.wire("ea", "blue", (0.15 + 0.5 * ramp(t, SEND[0] - 0.4, SEND[0])) * (1 - down))
      K.wire("ub", "blue", 0.15 + 0.4 * ramp(t, PULL - 0.5, PULL)); K.wire("db", "blue", 0.12 + 0.45 * ramp(t, POD[0] - 0.4, POD[0])); K.wire("eb", "blue", 0.12 + 0.5 * ramp(t, PULL, PULL + 0.4))
      halo("ka", beat(t, 0.4, 4.8) + beat(t, 6, 10.4) + beat(t, 11.2, 17)); halo("kb", beat(t, PULL - 0.3, LIVE))

      // 운영 클러스터: 찾은 것은 잠깐 초록으로 바뀝니다.
      const found = (i) => t > FIND[i] + 0.6 && t < 4.9
      const bad = (p, w) => clamp((ramp(t, HIT, HIT + 1.3) * 1.5 - (p.dx / w + 0.5)) * 4) > rnd(p.id + 5)
      const own = (name, i) => { if (lost < 1) K.vm(name, t, { a: 1 - lost, kind: (p) => (bad(p, K.G.vm[name][3]) ? "hot" : found(i) ? "green" : "blue") }) }
      A.pod.forEach(own); own("va", 3)
      A.pod.forEach((n, i) => { signal(ka, c(n), t, FIND[i]); signal(ka, c(n), t, 4.2 + i * 0.12, true) }); K.pulse("da", "green", (t - FIND[3] + 0.5) / 0.9)

      // 스냅샷 세 시점
      TAKE.forEach((s, i) => {
        const n = "s" + (i + 1), got = K.flow(va, c(n), t, s, 0.45, 0.75, "blue", 0.35)
        K.pulse("da", "green", (t - s + 0.9) / 0.9)
        if (t > s && lost < 1) K.vm(n, t, { a: 1 - lost, plate: ramp(t, s, s + 0.4) * (1 - lost), fill: got, kind: (p) => (bad(p, 0.7) ? "hot" : "blue") })
      })

      // 밖으로 내보내기: 데이터는 스냅샷에서, 앱의 정의는 파드에서 갑니다.
      SEND.forEach((s, i) => {
        const o = c("o" + (i + 1)), got = K.flow(c("s" + (i + 1)), o, t, s, 0.8, 1.2, "blue", 0.9)
        if (t < s + 2.2) K.flow(c(A.pod[i]), Object.assign(o.filter((p) => p.id % 4 === 0), { c: o.c, h: o.h }), t, s, 0.8, 1.2, "green", 0.9)
        K.pulse("ea", "blue", (t - s) / 1.3); K.pulse("ea", "blue", (t - s - 0.5) / 1.3)
        const safe = ramp(t, LOCK, LOCK + 0.6), used = i === 2 ? ramp(t, PULL, PULL + 0.4) : 0
        if (t > s) K.vm(o.name, t, { plate: ramp(t, s + 0.4, s + 1), fill: (p) => got(p) * (t > PULL && i < 2 ? 0.55 : 1), kind: (p) => (safe > rnd(p.id + 17) ? "green" : "blue"), a: 1 + 0.25 * used })
      })
      const g = K.g, [lx, ly, lz] = K.G.lock, ring = (t - LOCK) / 1.1
      if (ring > 0 && ring < 1) { const p = K.project([lx, ly + 0.15, lz]); g.globalAlpha = 1 - ring; g.strokeStyle = K.color.green; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], K.unit * (0.45 + 0.9 * ring), 0, 7); g.stroke() }

      // 다른 클러스터에서 복원: 볼륨 먼저, 그다음 파드
      const o3 = c("o3")
      K.pulse("ub", "blue", (t - PULL + 0.4) / 0.8); K.pulse("eb", "green", (t - PULL) / 0.9, true)
      if (t > VOL - 0.1) {
        const got = K.flow(o3, vb, t, VOL, 1.1, 1.2, "green", 0.9)
        K.pulse("eb", "blue", (t - VOL) / 1.3); K.pulse("eb", "blue", (t - VOL - 0.6) / 1.3)
        K.vm("vb", t, { plate: ramp(t, VOL + 0.5, VOL + 1.1), fill: got, kind: (p) => (live > rnd(p.id + 3) ? "blue" : "green") })
      }
      POD.forEach((s, i) => {
        const n = B.pod[i], got = K.flow(o3, c(n), t, s, 0.6, 1.1, "green", 1.1)
        signal(kb, c(n), t, s - 0.4)
        if (t > s) K.vm(n, t, { plate: ramp(t, s + 0.4, s + 1), fill: got, kind: (p) => (live > rnd(p.id + 3) ? "blue" : "green") })
      })
      if (t > POD[2] + 1) for (let k = 0; k < 3; k++) K.pulse("db", "blue", (t - POD[2] - 1 - k * 0.9) / 0.9, k % 2 === 1)
      if (t < HIT) for (let k = 0; k < 9; k++) K.pulse("da", "blue", (t - 0.2 - k * 2.1) / 0.9, k % 2 === 1, 0.1)
      K.flush()

      // 노트북: 남아 있는 복구 시점
      K.screen(({ say, block }) => {
        const s = t < 5.8 ? ["앱 찾는 중", "blue"] : t < 11 ? ["스냅샷 중", "blue"] : t < LOCK ? ["내보내는 중", "blue"] : t < HIT ? ["보호됨", "green"] : t < PULL - 0.5 ? ["연결 끊김", "hot"] : t < LIVE ? ["복원 중", "blue"] : ["복원 완료", "green"]
        say(s[0], 0.07, 0.2, s[1], 700)
        const row = (name, v, n, color) => { say(name, 0.07, v, "mute"); for (let i = 0; i < 3; i++) block(0.53 + i * 0.14, v - 0.09, 0.64 + i * 0.14, v + 0.09, i < n ? color : "#1c2c3d") }
        const s0 = t < HIT + 1.4 ? taken : 0
        row("스냅샷", 0.53, s0, "#58a9ff"); row("외부", 0.82, sent, t > LOCK ? "#46c98a" : "#58a9ff")
      })
      K.text("ha", t < HIT + 0.4 ? "앱 실행 중" : "응답 없음", t >= HIT + 0.4 ? "hot" : "")
      K.text("hb", t < PULL ? "대기" : t < LIVE ? "복원 중" : "앱 실행 중", t >= LIVE ? "green" : "")
      K.text("sa", t < TAKE[0] + 0.9 ? "볼륨" : t < HIT + 1.4 ? (K.wide ? "볼륨, " : "") + "스냅샷 " + taken + "개" : "스냅샷도 사라짐", t >= HIT + 1.4 ? "hot" : "")
      K.text("sb", t < VOL + 1.2 ? "비어 있음" : "볼륨")
      K.text("vt", !sent ? "비어 있음" : t < LOCK ? "백업 " + sent + "개" : "백업 3개, 잠김", t >= LOCK ? "green" : "")
      K.show("ka", 1 - 0.3 * down)
    }
    return { layout, frame }
  },
})
