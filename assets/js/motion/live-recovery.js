// Live Recovery: 스냅샷을 쌓아 두고, 공격을 받으면 클린룸에서 시점을 바꿔 가며 검사한 뒤 되돌립니다.
start("live-recovery", {
  at: [0, 6.6, 11.4, 17.4, 23.4, 30.6],
  draw(K) {
    const TAKE = [0.5, 1.5, 2.5, 3.5, 4.5], HIT = 7.2, FIRST = 11.9, SCAN1 = 13.9, BAD = 15.2, SECOND = 17.9, SCAN2 = 19.9, GOOD = 21.8, SAVE = 23.9, HOME = 26, LIVE = 28.6
    const BADSNAP = { 4: 0.35, 5: 0.7 } // 네 번째, 다섯 번째 시점은 이미 감염돼 있습니다.
    const layout = () => {
      const [x, , z, , , d] = K.G.vm.va
      if (K.wide) K.above("va", "va"); else K.put("va", K.project([x, K.top(0).y, z + d * 0.72]), -26)
      const s = K.top(2), t = K.G.vm.t3, r = K.G.room
      K.put("st", K.project([s.x, t[1] + t[4] / 2, t[2]]), -8, true)
      K.put("rm", K.project([r[0], r[4], r[2] - r[5] / 2]), -8, true)
      K.below("ha", 0, 6, K.wide ? 0 : -0.55); K.below("hb", 1, K.wide ? 14 : 12, K.wide ? 0 : 0.6)
    }
    const frame = (t) => {
      const sick = ramp(t, HIT, HIT + 2.2), wipe = ramp(t, HOME - 0.8, HOME), live = ramp(t, LIVE - 0.3, LIVE + 0.4), va = K.cloud("va"), vb = K.cloud("vb")
      const pick = t >= FIRST && t < SECOND - 0.5 ? 5 : t >= SECOND - 0.5 && t < SAVE ? 3 : 0
      K.glow(0, "blue", 0.8 * (1 - sick) + 0.8 * live); K.glow(0, "hot", 0.7 * sick * (1 - wipe)); K.glow(1, "blue", 0.5 * ramp(t, FIRST, FIRST + 1.5) * (1 - ramp(t, SAVE + 1.5, SAVE + 2.5)))
      K.wire("da", "blue", 0.5); K.wire("db", "blue", 0.2 + 0.4 * ramp(t, FIRST - 0.4, FIRST)); K.wire("m", "blue", 0.35)

      // 운영 가상 머신: 한쪽에서부터 암호화가 번집니다.
      const w = K.G.vm.va[3], bad = (p) => clamp((sick * 1.5 - (p.dx / w + 0.5)) * 4) > rnd(p.id + 5)
      if (wipe < 1) K.vm("va", t, { a: 1 - wipe, kind: (p) => (bad(p) ? "hot" : "blue") })

      // 스냅샷 다섯 시점
      TAKE.forEach((s, i) => {
        const n = i + 1, card = K.cloud("t" + n), got = K.flow(va, card, t, s, 0.5, 0.9, "blue", 0.6), dirty = (BADSNAP[n] || 0) * ramp(t, HIT + 1.6, HIT + 2.8)
        if (t > s) K.vm("t" + n, t, { plate: ramp(t, s, s + 0.4), fill: (p) => got(p) * (pick && pick !== n ? 0.45 : 1), kind: (p) => (rnd(p.id + n * 31) < dirty ? "hot" : "blue") })
      })

      // 클린룸에서 켜고 검사합니다. 훑고 지나간 곳부터 결과가 드러납니다.
      const room = (name, start, scan, end, gone) => {
        if (t < start || t > gone + 0.8) return
        const got = K.flow(K.cloud(name), vb, t, start, 1, 1, "blue", 0.7), pass = clamp((t - scan) / (end - scan)), depth = K.G.vm.vb[5], n = +name[1]
        K.vm("vb", t, { a: 1 - ramp(t, gone, gone + 0.7), plate: ramp(t, start, start + 0.5) * (1 - ramp(t, gone, gone + 0.7)), fill: got, kind: (p) => (p.dz / depth + 0.5 < pass * 1.05 && rnd(p.id + 11) < (BADSNAP[n] || 0) * 0.55 ? "hot" : t > end && !BADSNAP[n] ? "green" : "blue") })
        if (pass > 0 && pass < 1) sweep(pass)
      }
      room("t5", FIRST, SCAN1, BAD, 16.4); room("t3", SECOND, SCAN2, GOOD - 0.2, SAVE + 1.6)

      // 깨끗한 것을 스냅샷으로 남긴 뒤 운영 환경으로 옮깁니다.
      const lid = K.lid(2)
      K.flow(vb, lid, t, SAVE, 0.9, 0.9, "green", 0.9)
      if (t > HOME - 0.2) { const got = K.flow(lid, va, t, HOME, 1.4, 1.1, "blue", 0.9); K.vm("va", t, { plate: ramp(t, HOME, HOME + 0.6), fill: (p) => got(p) * (0.55 + 0.45 * live) }) }
      K.flush()

      // 노트북: 시점마다 데이터가 바뀐 정도
      K.screen(({ say, bar, block }) => {
        const low = K.W < 320 // 글자를 더 줄일 수 없는 작은 화면에서는 두 줄을 벌립니다.
        say("스냅샷 시점", 0.07, low ? 0.12 : 0.17, "", 700)
        const s = t < HIT + 1.6 ? ["쌓는 중", "mute"] : t < FIRST ? ["이상 징후", "hot"] : t < BAD ? ["검사 중", "blue"] : t < SECOND ? ["감염 발견", "hot"] : t < GOOD ? ["다시 검사", "blue"] : t < LIVE ? ["깨끗함", "green"] : ["복구 끝", "green"]
        say(s[0], 0.07, low ? 0.37 : 0.36, s[1], 700)
        TAKE.forEach((at, i) => {
          const u = 0.14 + i * 0.18, a = ramp(t, at + 1, at + 1.4), h = [0.1, 0.14, 0.12, 0.3, 0.38][i]
          if (pick === i + 1) block(u - 0.075, 0.48, u + 0.075, 0.97, "#1d3a57")
          if (a) bar(u, 0.91, 0.91 - h * a, i > 2 && t > HIT + 1.6 ? "hot" : "blue", 1, 0.17)
        })
      })
      K.text("va", t < HIT + 0.5 ? "실행 중" : t < HOME ? "암호화됨" : t < LIVE ? "되돌리는 중" : "실행 중", t >= HIT + 0.5 && t < HOME ? "hot" : "")
      K.text("rm", t < FIRST ? "격리된 공간" : t < SCAN1 ? "켜는 중" : t < BAD ? "검사 중" : t < 16.4 ? "감염 발견" : t < SECOND ? "지움" : t < SCAN2 ? "켜는 중" : t < GOOD - 0.2 ? "검사 중" : t < SAVE + 2.4 ? "깨끗함" : "격리된 공간", t >= BAD && t < SECOND ? "hot" : t >= GOOD - 0.2 && t < SAVE + 2.4 ? "green" : "")
    }
    // 뒤에서 앞으로 훑는 빛 한 장
    const sweep = (u) => {
      const [x, y, z, w, h, d] = K.G.vm.vb, zz = z - d / 2 + d * u, g = K.g, q = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => K.project([x + a * (w / 2 + 0.12), y + b * (h / 2 + 0.15), zz]))
      g.beginPath(); q.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath()
      g.globalAlpha = 0.16; g.fillStyle = K.color.blue; g.fill(); g.globalAlpha = 0.9; g.strokeStyle = K.color.blue; g.lineWidth = 1.5; g.stroke()
    }
    return { layout, frame }
  },
})
