// Velero: 앱의 정의를 모으고 볼륨의 스냅샷을 오브젝트 저장소로 옮긴 뒤 스냅샷을 지웁니다. 클러스터를 잃으면 새 클러스터에서 되살립니다.
// 파란 점은 앱의 데이터, 초록 점은 Velero가 압축한 백업입니다.
start("velero", {
  at: [0, 5, 8.4, 22, 27.2, 36.6],
  draw(K) {
    // 백업 세 번: 스냅샷(TAKE), 옮기기(SEND), 다 옮기고 지우기(CLEAR)
    const FIND = [0.9, 1.5, 2.1], TAKE = [5.8, 12.6, 17.2], SEND = [8.8, 13.9, 18.5], CLEAR = [11.5, 16.3, 20.9], GO = 0.9, HIT = 22.6, LIST = 27.6, PULL = 28.6, VOL = 30.4, POD = [32, 32.4, 32.8], LIVE = 34.6
    const A = { pod: ["pa1", "pa2", "pa3"], unit: [0, 1] }, B = { pod: ["pb1", "pb2", "pb3"], unit: [2, 3] }
    const layout = () => {
      const [rx, ry, rz, , rh, rd] = K.G.room, out = K.wide ? 0 : 0.75, top = (k, i, name) => { const [x, y, z, , h, d] = K.G.vm[name], u = K.G.unit[i][0]; K.put(k, K.project([u + Math.sign(u) * out, y + h / 2, z - d / 2]), -8, true) }
      const p = K.project([rx, ry + rh, rz - rd / 2]); K.put("vt", [p[0], Math.max(p[1], 48)], -8, true) // 아주 좁은 화면에서도 위로 잘리지 않게 합니다.
      top("sa", 1, "va"); top("sb", 3, "vb")
      if (K.wide) { K.above("ka", "ka", -5); K.above("kb", "kb", -5) } else { K.onLid("ka", "ka", 0, -5); K.onLid("kb", "kb", 2, -5) }
      K.below("ha", 0, 6, K.wide ? -0.7 : -0.45); K.below("hb", 2, 6, K.wide ? 0.7 : 0.45)
    }
    const frame = (t) => {
      const down = ramp(t, HIT, HIT + 1.1), lost = ramp(t, HIT + 0.9, HIT + 2.6), live = ramp(t, LIVE - 0.4, LIVE + 0.4), c = K.cloud, ka = c("ka"), kb = c("kb"), va = c("va"), vb = c("vb"), s1 = c("s1")
      const sent = SEND.filter((s) => t > s + GO + 1.6).length, n = TAKE.findLastIndex((s) => t >= s), snap = n >= 0 && t < CLEAR[n] + 0.6

      // 불이 꺼진 장비
      if (down) { for (const i of A.unit) K.photo("down", K.server(i), down); K.photo("down", K.box("ka"), down) }
      K.glow(0, "blue", 0.7 * (1 - down)); K.glow(1, "blue", 0.5 * (1 - down)); K.glow(2, "blue", 0.8 * live); K.glow(3, "blue", 0.5 * ramp(t, VOL + 1, VOL + 2))
      for (const i of A.unit) K.glow(i, "hot", 0.75 * ramp(t, HIT - 0.2, HIT + 0.5) * (1 - lost))
      K.glow(4, "green", 0.45 * ramp(t, HIT + 1, HIT + 1.8))
      K.wire("ua", "blue", 0.45 * (1 - down)); K.wire("da", "blue", 0.55 * (1 - down)); K.wire("ea", "blue", (0.15 + 0.5 * ramp(t, SEND[0] - 0.4, SEND[0])) * (1 - down))
      K.wire("ub", "blue", 0.15 + 0.4 * ramp(t, LIST - 0.5, LIST)); K.wire("db", "blue", 0.12 + 0.45 * ramp(t, VOL - 0.4, VOL)); K.wire("eb", "blue", 0.12 + 0.5 * ramp(t, LIST, LIST + 0.4))
      K.aura("ka", beat(t, 0.4, 4.6) + TAKE.reduce((v, s, i) => v + beat(t, s - 0.3, CLEAR[i]), 0)); K.aura("kb", beat(t, LIST - 0.2, LIVE))

      // 운영 클러스터: 정의를 읽은 파드는 잠깐 초록으로 바뀝니다.
      const found = (i) => t > FIND[i] + 0.6 && t < 4.7
      const bad = (p, w) => clamp((ramp(t, HIT, HIT + 1.3) * 1.5 - (p.dx / w + 0.5)) * 4) > rnd(p.id + 5)
      const own = (name, i) => { if (lost < 1) K.vm(name, t, { a: 1 - lost, kind: (p) => (bad(p, K.G.vm[name][3]) ? "hot" : i < 3 && found(i) ? "green" : "blue") }) }
      A.pod.forEach(own); own("va", 3)
      A.pod.forEach((name, i) => { K.signal(ka, c(name), t, FIND[i]); K.signal(ka, c(name), t, 3 + i * 0.25, true) })

      // 스냅샷은 데이터를 옮기는 동안만 있습니다.
      TAKE.forEach((s, i) => {
        const got = K.flow(va, s1, t, s, 0.4, 0.7, "blue", 0.35), off = ramp(t, CLEAR[i], CLEAR[i] + 0.6)
        K.pulse("da", "green", (t - s + 0.9) / 0.9); K.pulse("da", "green", (t - CLEAR[i] + 0.7) / 0.8)
        if (t > s && off < 1) K.vm("s1", t, { a: 1 - off, plate: ramp(t, s, s + 0.4) * (1 - off), fill: got })
      })

      // 옮기기: Velero가 스냅샷의 데이터와 파드의 정의를 읽어 줄인 뒤 저장소에 올립니다.
      SEND.forEach((s, i) => {
        const o = c("o" + (i + 1)), used = i === 2 ? ramp(t, PULL, PULL + 0.4) : 0, part = (k) => Object.assign(ka.filter((p) => p.id % k === 0), { c: ka.c, h: ka.h })
        K.flow(s1, ka, t, s, 0.6, 0.8, "blue", 0.6)
        A.pod.forEach((name) => K.flow(c(name), part(5), t, s + 0.15, 0.4, 0.7, "blue", 0.45))
        const got = K.flow(ka, Object.assign(o.filter((p) => p.id % 2 === 0), { c: o.c, h: o.h }), t, s + GO, 0.6, 1, "green", 0.7)
        K.pulse("da", "blue", (t - s) / 0.8, true); K.pulse("ea", "green", (t - s - GO) / 1.1); K.pulse("ea", "green", (t - s - GO - 0.4) / 1.1)
        if (t > s + GO) K.vm(o.name, t, { plate: ramp(t, s + GO + 0.4, s + GO + 1), fill: (p) => got(p) * (t > PULL && i < 2 ? 0.45 : 1), kind: () => "green", a: 1 + 0.25 * used })
      })

      // 새 클러스터: 저장소의 목록을 먼저 읽고, 볼륨, 파드 차례로 만듭니다.
      K.pulse("ub", "blue", (t - LIST + 0.4) / 0.8)
      ;[1, 2, 3].forEach((i) => K.signal(c("o" + i), kb, t, LIST + i * 0.14))
      for (const s of [PULL, VOL + 0.6]) { K.flow(c("o3"), kb, t, s, 0.9, 1.1, "green", 0.7); K.pulse("eb", "green", (t - s) / 1.2, true); K.pulse("eb", "green", (t - s - 0.5) / 1.2, true) }
      const on = () => 0.6 + 0.4 * live
      if (t > VOL - 0.1) {
        const got = K.flow(kb, vb, t, VOL, 0.8, 0.9, "blue", 0.6)
        K.pulse("db", "blue", (t - VOL) / 0.9); K.pulse("db", "blue", (t - VOL - 0.5) / 0.9)
        K.vm("vb", t, { plate: ramp(t, VOL + 0.4, VOL + 1), fill: (p) => got(p) * on() })
      }
      POD.forEach((s, i) => {
        const name = B.pod[i], got = K.flow(kb, c(name), t, s, 0.6, 0.8, "blue", 0.5)
        if (t > s) K.vm(name, t, { plate: ramp(t, s + 0.3, s + 0.9), fill: (p) => got(p) * on() })
      })
      if (t > LIVE - 0.4) for (let k = 0; k < 2; k++) K.pulse("db", "blue", (t - LIVE + 0.4 - k * 0.9) / 0.9, k % 2 === 1)
      if (t < HIT) for (let k = 0; k < 10; k++) K.pulse("da", "blue", (t - 0.2 - k * 2.3) / 0.9, k % 2 === 1, 0.1)
      K.flush()

      // 노트북: 지금 스토리지에 있는 스냅샷과 저장소에 있는 백업
      K.screen(({ say, block }) => {
        const s = t < 5 ? ["정의 모으는 중", "blue"] : t < HIT ? (snap ? (t < SEND[n] ? ["스냅샷 중", "blue"] : t < CLEAR[n] ? ["옮기는 중", "blue"] : ["스냅샷 지움", "green"]) : ["백업 완료", "green"]) : t < LIST ? ["연결 끊김", "hot"] : t < PULL ? ["목록 읽는 중", "blue"] : t < LIVE ? ["복원 중", "blue"] : ["복원 완료", "green"]
        say(s[0], 0.07, 0.2, s[1], 700)
        const row = (name, v, k, color, of) => { say(name, 0.07, v, "mute"); for (let i = 0; i < of; i++) block(0.53 + i * 0.14, v - 0.09, 0.64 + i * 0.14, v + 0.09, i < k ? color : "#1c2c3d") }
        row("스냅샷", 0.53, snap && t > TAKE[n] + 0.8 && t < CLEAR[n] ? 1 : 0, "#58a9ff", 1); row("백업", 0.82, sent, "#46c98a", 3)
      })
      K.text("ha", t < HIT + 0.4 ? "앱 실행 중" : "응답 없음", t >= HIT + 0.4 ? "hot" : "")
      K.text("hb", t < LIST ? "대기" : t < LIVE ? "복원 중" : "앱 실행 중", t >= LIVE ? "green" : "")
      K.text("sa", t >= HIT + 1.4 ? "볼륨도 사라짐" : snap && t > TAKE[n] + 0.8 && t < CLEAR[n] ? "볼륨, 스냅샷" : "볼륨", t >= HIT + 1.4 ? "hot" : "")
      K.text("sb", t < VOL + 1.2 ? "비어 있음" : "볼륨")
      K.text("vt", sent ? "백업 " + sent + "개" : "비어 있음", t >= HIT + 1 ? "green" : "")
      K.show("ka", 1 - 0.3 * down)
    }
    return { layout, frame }
  },
})
