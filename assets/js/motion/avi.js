// Avi: 요청을 서버로 나누고, 멈춘 서버는 빼고, 멈춘 Service Engine은 새로 채웁니다.
start("avi", {
  at: [0, 6, 12, 16.8, 21.6, 28.2],
  draw(K) {
    const DOWN = 6.5, OUT = 9.4, BACK = 12.5, FULL = 16, LOST = 17.3, SHIFT = 18.2, BUILD = 22.2, READY = 25.4
    // 장비 순서: 0 SE 1, 1 SE 2, 2~4 Controller, 5~7 서버
    const APP = 5, GAP = 0.15, LEG = [0.75, 0.55, 0.6]
    const layout = () => {
      const out = K.wide ? 0.9 : 0.65
      K.below("e1", 0, 5, -out); K.below("e2", 1, 5, out)
      for (const n of [1, 2, 3]) K.above("s" + n, "s" + n, -5)
      // 작은 휴대폰에서는 양옆 케이블 사이가 좁아 이름을 장비의 검은 앞면에 놓습니다. 글자 색은 custom.css에 있습니다.
      const c = K.top(4), low = K.W < 320; K.put("ct", K.project([0, c.y, low ? c.front : c.front - 0.45]), low ? 7 : -10)
    }
    // k번째 요청이 갈 곳. 같은 k는 항상 같은 길로 갑니다.
    const route = (k) => {
      const s = k * GAP, r = rnd(k * 3 + 1), se = s >= SHIFT && s < READY ? 1 : k % 2
      const share = s < OUT - 0.7 ? 1 : s < BACK + 1 ? 0 : ramp(s, BACK + 1, FULL)
      const app = r < share / 3 ? 2 : k % 4 < 2 === (rnd(k) < 0.5) ? 1 : 3
      return { s, se, app }
    }
    const frame = (t) => {
      const dead = ramp(t, DOWN, DOWN + 0.4) * (1 - ramp(t, BACK, BACK + 0.4)), app2 = 1 - ramp(t, DOWN, DOWN + 0.6) + ramp(t, BACK + 0.2, BACK + 1), se1 = 1 - ramp(t, LOST, LOST + 0.6), make = t > BUILD
      K.photo("down", K.server(APP + 1), dead)
      K.glow(0, "blue", 0.8 * (se1 + ramp(t, READY - 0.4, READY + 0.4))); K.glow(1, "blue", 0.8 + 0.4 * ramp(t, SHIFT, SHIFT + 0.5) * (1 - ramp(t, READY, READY + 0.6)))
      for (const i of [0, 1, 2]) K.glow(APP + i, "blue", 0.5 * (i === 1 ? app2 : 1))
      const one = t < LOST || t >= READY ? 0.55 : 0.12
      K.wire("ua", "blue", one); K.wire("wa", "blue", one); K.wire("ub", "blue", 0.55); K.wire("wb", "blue", 0.55)
      K.wire("s1", "blue", 0.5); K.wire("s3", "blue", 0.5); K.wire("s2", dead > 0.5 ? "hot" : "blue", dead > 0.5 ? 0.3 : 0.5)

      if (se1 > 0.01) K.vm("sea", t, { a: se1 })
      K.vm("seb", t); K.vm("s1", t); K.vm("s3", t); K.vm("s2", t, { a: clamp(app2) })
      if (make) { // Controller가 새 Service Engine을 만듭니다.
        const lid = K.lid(4), sea = K.cloud("sea"), got = K.flow(lid, sea, t, BUILD + 0.2, 1.9, 1, "blue", 0.6)
        K.glow(4, "blue", ramp(t, BUILD - 0.4, BUILD) * (1 - ramp(t, READY - 0.6, READY)))
        K.vm("sea", t, { plate: ramp(t, BUILD, BUILD + 0.6), fill: (p) => got(p) * (0.55 + 0.45 * ramp(t, READY - 0.4, READY + 0.3)) })
      }

      // 요청은 사용자 → Service Engine → 서버로 갔다가 같은 길로 돌아옵니다.
      const trip = LEG[0] + LEG[1] + LEG[2]
      for (let k = Math.floor((t - trip * 2) / GAP); k * GAP < t; k++) {
        const { s, se, app } = route(k), e = se ? "b" : "a", u = t - s
        if (!se && s + trip * 2 > LOST && s < LOST && t > LOST) continue
        if (app === 2 && u > trip - 0.3 && s + trip > DOWN && s < BACK) continue // 멈춘 서버는 답하지 않습니다.
        if (u < trip) { K.pulse("u" + e, "blue", u / LEG[0], false, 0.12, 6); K.pulse("w" + e, "blue", (u - LEG[0]) / LEG[1], false, 0.11, 6); K.pulse("s" + app, "blue", (u - LEG[0] - LEG[1]) / LEG[2], false, 0.11, 6) }
        else { const v = u - trip; K.pulse("s" + app, "blue", v / LEG[2], true, 0.08, 3); K.pulse("w" + e, "blue", (v - LEG[2]) / LEG[1], true, 0.08, 3); K.pulse("u" + e, "blue", (v - LEG[2] - LEG[1]) / LEG[0], true, 0.08, 3) }
      }
      // Service Engine이 서버 2의 상태를 확인하지만 답이 없습니다.
      for (const s of [6.9, 7.7, 8.5]) { for (const e of ["a", "b"]) K.pulse("w" + e, "hot", (t - s) / 0.4, false, 0.15); K.pulse("s2", "hot", (t - s - 0.4) / 0.4, false, 0.16) }
      K.flush()
      // 멈춘 서버나 Service Engine으로 가던 요청만 잠깐 늦어집니다.
      const slow = (s) => (s > DOWN && s < OUT) || (s > LOST && s < SHIFT)
      K.replies(t, "192.0.2.80", (s) => slow(s) && Math.round(s / 0.24) % (s < OUT ? 3 : 2) === 0, slow(t) ? "일부 지연" : "")

      // 연결 수: 설명을 돕는 예시 값입니다.
      const out = ramp(t, DOWN + 0.6, OUT) * (1 - ramp(t, BACK + 1, FULL)), n = Math.round(8 + 4 * out)
      K.text("s1", `연결 ${n}`); K.text("s3", `연결 ${n}`)
      K.text("s2", t < DOWN || t >= BACK + 1 ? `연결 ${Math.round(8 * (1 - out))}` : t < OUT ? "응답 없음" : t < BACK ? "빠짐" : "확인 중", t >= DOWN && t < BACK + 1 ? "hot" : "")
      K.text("e1", t < LOST ? "실행 중" : t < BUILD ? "멈춤" : t < READY ? "새로 만드는 중" : "실행 중", t >= LOST && t < BUILD ? "hot" : "")
    }
    return { layout, frame }
  },
})
