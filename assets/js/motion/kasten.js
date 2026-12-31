// Kasten: 앱을 찾아 스냅샷을 남기고, 클러스터 밖으로 내보낸 뒤, 클러스터를 잃으면 다른 클러스터에서 되살립니다.
// 파란 점은 앱의 데이터, 초록 점은 Kasten이 압축하고 암호화한 백업입니다. 데이터는 나갈 때도 들어올 때도 Kasten을 거칩니다.
start("kasten", {
  at: [0, 5.8, 11, 20.2, 25.6, 35],
  draw(K) {
    const FIND = [0.9, 1.5, 2.1, 3.0], TAKE = [6.2, 7.7, 9.2], SEND = [11.4, 13.2, 15], GO = 0.9, LOCK = 18.2, HIT = 20.8, PULL = 26, VOL = 28, POD = [30, 30.4, 30.8], LIVE = 32.8
    const A = { pod: ["pa1", "pa2", "pa3"], unit: [0, 1] }, B = { pod: ["pb1", "pb2", "pb3"], unit: [2, 3] }
    const layout = () => {
      const [rx, ry, rz, , rh, rd] = K.G.room, out = K.wide ? 0 : 0.75, top = (k, i, name) => { const [x, y, z, , h, d] = K.G.vm[name], u = K.G.unit[i][0]; K.put(k, K.project([u + Math.sign(u) * out, y + h / 2, z - d / 2]), -8, true) }
      const p = K.project([rx, ry + rh, rz - rd / 2]); K.put("vt", [p[0], Math.max(p[1], 48)], -8, true) // 아주 좁은 화면에서도 위로 잘리지 않게 합니다.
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
      const sent = SEND.filter((s) => t > s + GO + 1.7).length, taken = TAKE.filter((s) => t > s + 0.9).length

      // 불이 꺼진 장비
      if (down) { for (const i of A.unit) K.photo("down", K.server(i), down); K.photo("down", K.box("ka"), down) }
      K.glow(0, "blue", 0.7 * (1 - down)); K.glow(1, "blue", 0.5 * (1 - down)); K.glow(2, "blue", 0.8 * live); K.glow(3, "blue", 0.5 * ramp(t, VOL + 1, VOL + 2))
      for (const i of A.unit) K.glow(i, "hot", 0.75 * ramp(t, HIT - 0.2, HIT + 0.5) * (1 - lost))
      K.glow(4, "green", 0.45 * ramp(t, LOCK, LOCK + 0.8))
      K.wire("ua", "blue", 0.45 * (1 - down)); K.wire("da", "blue", 0.55 * (1 - down)); K.wire("ea", "blue", (0.15 + 0.5 * ramp(t, SEND[0] - 0.4, SEND[0])) * (1 - down))
      K.wire("ub", "blue", 0.15 + 0.4 * ramp(t, PULL - 0.5, PULL)); K.wire("db", "blue", 0.12 + 0.45 * ramp(t, VOL - 0.4, VOL)); K.wire("eb", "blue", 0.12 + 0.5 * ramp(t, PULL, PULL + 0.4))
      halo("ka", beat(t, 0.4, 4.8) + beat(t, 6, 10.4) + beat(t, 11.2, 17.6)); halo("kb", beat(t, PULL - 0.3, LIVE))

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

      // 밖으로 내보내기: Kasten이 스냅샷의 데이터와 파드의 정의를 읽고, 줄여서 암호화한 것만 보냅니다.
      SEND.forEach((s, i) => {
        const o = c("o" + (i + 1)), used = i === 2 ? ramp(t, PULL, PULL + 0.4) : 0, part = (n) => Object.assign(ka.filter((p) => p.id % n === 0), { c: ka.c, h: ka.h })
        K.flow(c("s" + (i + 1)), ka, t, s, 0.6, 0.8, "blue", 0.6)
        K.flow(c(A.pod[i]), part(3), t, s + 0.15, 0.4, 0.7, "blue", 0.45)
        const got = K.flow(ka, Object.assign(o.filter((p) => p.id % 2 === 0), { c: o.c, h: o.h }), t, s + GO, 0.6, 1, "green", 0.7)
        K.pulse("da", "blue", (t - s) / 0.8, true); K.pulse("ea", "green", (t - s - GO) / 1.1); K.pulse("ea", "green", (t - s - GO - 0.4) / 1.1)
        if (t > s + GO) K.vm(o.name, t, { plate: ramp(t, s + GO + 0.4, s + GO + 1), fill: (p) => got(p) * (t > PULL && i < 2 ? 0.45 : 1), kind: () => "green", a: 1 + 0.25 * used })
      })
      const g = K.g, [lx, ly, lz] = K.G.lock, ring = (t - LOCK) / 1.1
      K.photo("down", [-0.62, 0.95].flatMap((x) => [-0.4, 0.95].flatMap((y) => [-0.2, 0.2].map((z) => [lx + x, ly + y, lz + z]))), ramp(t, LOCK, LOCK + 0.12))
      if (ring > 0 && ring < 1) { const p = K.project([lx, ly + 0.15, lz]); g.globalAlpha = 1 - ring; g.strokeStyle = K.color.green; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], K.unit * (0.45 + 0.9 * ring), 0, 7); g.stroke() }

      // 다른 클러스터에서 복원: 복구 쪽 Kasten이 백업을 받아 풀고, 볼륨 먼저, 그다음 파드를 만듭니다.
      K.pulse("ub", "blue", (t - PULL + 0.4) / 0.8)
      for (const s of [PULL, VOL + 0.8]) { K.flow(c("o3"), kb, t, s, 0.9, 1.1, "green", 0.7); K.pulse("eb", "green", (t - s) / 1.2, true); K.pulse("eb", "green", (t - s - 0.5) / 1.2, true) }
      const on = (p) => 0.6 + 0.4 * live
      if (t > VOL - 0.1) {
        const got = K.flow(kb, vb, t, VOL, 1, 0.9, "blue", 0.6)
        K.pulse("db", "blue", (t - VOL) / 0.9); K.pulse("db", "blue", (t - VOL - 0.5) / 0.9)
        K.vm("vb", t, { plate: ramp(t, VOL + 0.4, VOL + 1), fill: (p) => got(p) * on(p) })
      }
      POD.forEach((s, i) => {
        const n = B.pod[i], got = K.flow(kb, c(n), t, s, 0.6, 0.8, "blue", 0.5)
        if (t > s) K.vm(n, t, { plate: ramp(t, s + 0.3, s + 0.9), fill: (p) => got(p) * on(p) })
      })
      if (t > POD[2] + 1) for (let k = 0; k < 3; k++) K.pulse("db", "blue", (t - POD[2] - 1 - k * 0.9) / 0.9, k % 2 === 1)
      if (t < HIT) for (let k = 0; k < 9; k++) K.pulse("da", "blue", (t - 0.2 - k * 2.3) / 0.9, k % 2 === 1, 0.1)
      K.flush()

      // 노트북: 남아 있는 복구 시점
      K.screen(({ say, block }) => {
        const s = t < 5.8 ? ["앱 찾는 중", "blue"] : t < 11 ? ["스냅샷 중", "blue"] : t < LOCK ? ["내보내는 중", "blue"] : t < HIT ? ["보호됨", "green"] : t < PULL - 0.5 ? ["연결 끊김", "hot"] : t < LIVE ? ["복원 중", "blue"] : ["복원 완료", "green"]
        say(s[0], 0.07, 0.2, s[1], 700)
        const row = (name, v, n, color) => { say(name, 0.07, v, "mute"); for (let i = 0; i < 3; i++) block(0.53 + i * 0.14, v - 0.09, 0.64 + i * 0.14, v + 0.09, i < n ? color : "#1c2c3d") }
        const s0 = t < HIT + 1.4 ? taken : 0
        row("스냅샷", 0.53, s0, "#58a9ff"); row("외부", 0.82, sent, "#46c98a")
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
