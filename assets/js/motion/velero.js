// Velero: 명령 한 줄로 앱의 정의와 볼륨을 백업하고, 네임스페이스를 지운 뒤 같은 저장소에서 되살립니다.
// 정의는 Velero가, 볼륨 데이터는 노드마다 있는 에이전트가 나릅니다. 파란 점은 앱의 데이터, 초록 점은 저장소로 보낸 백업입니다.
start("velero", {
  at: [0, 6, 11.2, 18.6, 23.4, 34],
  draw(K) {
    // TYPE 명령 입력, TAKE 스냅샷, FILE 정의 올리기, SEND 데이터 옮기기, CLEAR 스냅샷 지우기
    const TYPE = [0.4, 2.2], ASK = [3, 3.5], TAKE = 6.4, FILE = 8.8, SEND = [11.5, 12.3], GO = 1, CLEAR = 16.6
    const HIT = 19.4, BACK = [23.7, 25.2], READ = 25.8, VOL = [27.4, 27.9], POD = [30.6, 31.1], LIVE = 32.4
    const PODS = ["p1", "p2"], AGENT = ["g1", "g2"], DISK = ["d1", "d2"], SNAP = ["s1", "s2"], DATA = ["o1", "o2"], DOCS = ["f1", "f2", "f3"]
    const layout = () => {
      const w = K.wide, G = K.G, mid = (G.vm.o1[0] + G.vm.o2[0]) / 2
      const over = (k, x, name) => { const [, y, z, , h, d] = G.vm[name]; K.put(k, K.project([x, y + h / 2, z - d / 2]), -8, true) }
      over("sg", G.unit[3][0], "d1"); if (w) over("os", G.unit[4][0], "f1"); else K.below("os", 4, 2, -3)
      K.onLid("fd", "f3", 4, w ? -9 : 1, w ? -6 : 0); K.put("od", K.project([mid, K.top(4).y, G.vm.f3[2] + 0.1]), w ? -9 : 1)
      PODS.forEach((p, i) => K.onLid(p, p, i, w ? 2 : 6)); K.onLid("ve", "v", 2, w ? 2 : 6)
      K.below("a1", 0, 0, w ? -0.4 : -0.3); K.below("a2", 1, 0, w ? -0.4 : -0.3)
    }
    const frame = (t) => {
      const c = K.cloud, v = c("v"), lost = ramp(t, HIT + 0.7, HIT + 2.3), live = ramp(t, LIVE - 0.4, LIVE + 0.4), pick = (A, k) => Object.assign(A.filter((p) => p.id % k === 0), { c: A.c, h: A.h })

      // 장비의 빛
      K.glow(3, "blue", 0.5 * (1 - lost) + 0.5 * ramp(t, VOL[0] + 1, VOL[0] + 2)); K.glow(4, "green", 0.5 * ramp(t, FILE + 1, FILE + 2))
      ;[0, 1].forEach((i) => { K.glow(i, "blue", 0.6 * (1 - lost) + 0.6 * live); K.glow(i, "hot", 0.7 * ramp(t, HIT, HIT + 0.6) * (1 - lost)) }); K.glow(2, "green", 0.35)
      const run = (a, b) => ramp(t, a - 0.3, a) * (1 - ramp(t, b, b + 0.5))
      K.wire("u", "green", 0.55 * Math.max(run(TYPE[1], ASK[0]), run(BACK[1], READ)))
      K.wire("e3", "green", 0.6 * Math.max(run(FILE, FILE + 1.8), run(READ, READ + 1.3)))
      ;[0, 1].forEach((i) => { K.wire("e" + (i + 1), "green", 0.6 * Math.max(run(SEND[i] + GO, CLEAR - 0.6), run(VOL[i] - 0.9, POD[0] - 0.4))); K.wire("d" + (i + 1), "blue", 0.2 + 0.45 * Math.max(run(SEND[i], CLEAR - 0.6), run(VOL[i], POD[0] - 0.2))) })
      K.aura("v", beat(t, TYPE[1] + 0.4, FILE + 1.8) + beat(t, BACK[1] + 0.3, LIVE))
      AGENT.forEach((g, i) => K.aura(g, beat(t, SEND[i], CLEAR) + beat(t, VOL[i] - 0.8, POD[0])))

      // 명령이 Velero에 닿습니다.
      for (const s of [TYPE[1], BACK[1]]) for (const k of [0, 0.35]) K.pulse("u", "green", (t - s - k) / 0.9)

      // 파드와 볼륨. 정의를 읽은 파드는 잠깐 초록으로 바뀝니다.
      const bad = (p, w) => clamp((ramp(t, HIT, HIT + 1.3) * 1.5 - (p.dx / w + 0.5)) * 4) > rnd(p.id + 5)
      const own = (name, i) => { if (lost < 1) K.vm(name, t, { a: 1 - lost, kind: (p) => (bad(p, K.G.vm[name][3]) ? "hot" : i !== undefined && t > ASK[i] + 0.7 && t < 5.7 ? "green" : "blue") }) }
      PODS.forEach(own); DISK.forEach((d) => own(d))
      PODS.forEach((p, i) => { K.signal(v, c(p), t, ASK[i]); K.signal(v, c(p), t, ASK[i] + 0.95, true) })

      // 스냅샷은 데이터를 옮기는 동안만 있습니다.
      SNAP.forEach((s, i) => {
        const at = TAKE + i * 0.4, got = K.flow(c(DISK[i]), c(s), t, at, 0.4, 0.8, "blue", 0.45), off = ramp(t, CLEAR + i * 0.25, CLEAR + 0.8 + i * 0.25)
        if (t > at && off < 1) K.vm(s, t, { a: 1 - off, plate: ramp(t, at, at + 0.5) * (1 - off), fill: got })
      })

      // 정의는 Velero가 올립니다.
      for (const k of [0, 0.4, 0.8]) K.pulse("e3", "green", (t - FILE - k) / 1.1)
      const used = beat(t, READ - 0.2, READ + 1.4)
      DOCS.forEach((f, i) => { const s = FILE + i * 0.3, got = K.flow(v, c(f), t, s, 0.5, 1.1, "green", 1); if (t > s) K.vm(f, t, { plate: ramp(t, s + 0.6, s + 1.2), fill: (p) => got(p) * (1 + 0.3 * used), kind: () => "green" }) })

      // 볼륨 데이터는 노드의 에이전트가 스냅샷에서 읽어 올립니다.
      SEND.forEach((s, i) => {
        const g = c(AGENT[i]), o = c(DATA[i]), n = i + 1
        K.flow(c(SNAP[i]), g, t, s, 2.4, 0.9, "blue", 0.7)
        const got = K.flow(g, o, t, s + GO, 2.2, 1.3, "green", 1.2)
        for (let k = 0; k < 5; k++) { K.pulse("d" + n, "blue", (t - s - k * 0.6) / 0.8); K.pulse("e" + n, "green", (t - s - GO - k * 0.6) / 1.4) }
        if (t > s + GO) K.vm(o.name, t, { plate: ramp(t, s + GO + 0.8, s + GO + 1.6), fill: got, kind: () => "green", a: 1 + 0.25 * run(VOL[i] - 0.9, POD[0]) })
      })

      // 복원: 정의를 먼저 읽고, 에이전트가 볼륨을 채우고, 파드를 만듭니다.
      DOCS.forEach((f, i) => K.signal(c(f), v, t, READ + i * 0.25)); for (const k of [0, 0.4]) K.pulse("e3", "green", (t - READ - k) / 1.1, true)
      const on = 0.65 + 0.35 * live
      VOL.forEach((s, i) => {
        const g = c(AGENT[i]), d = c(DISK[i]), n = i + 1
        K.flow(c(DATA[i]), g, t, s - 0.9, 1.6, 1.2, "green", 1.2); const got = K.flow(g, d, t, s, 1.6, 0.9, "blue", 0.8)
        for (let k = 0; k < 4; k++) { K.pulse("e" + n, "green", (t - s + 0.9 - k * 0.5) / 1.3, true); K.pulse("d" + n, "blue", (t - s - k * 0.5) / 0.8, true) }
        if (t > s) K.vm(d.name, t, { plate: ramp(t, s + 0.2, s + 0.8), fill: (p) => got(p) * on })
      })
      POD.forEach((s, i) => { const p = c(PODS[i]); K.signal(v, p, t, s - 0.3); const got = K.flow(pick(v, 2), p, t, s, 0.6, 0.8, "blue", 0.5); if (t > s) K.vm(p.name, t, { plate: ramp(t, s + 0.2, s + 0.8), fill: (q) => got(q) * on }) })
      if (t < HIT || t > LIVE) for (const [i, n] of [[0, "d1"], [1, "d2"]]) for (let k = 0; k < 16; k++) { const s = 0.3 + i * 0.7 + k * 2.2; if ((s < SEND[0] - 1) || (s > CLEAR && s < HIT - 1) || s > LIVE - 0.4) K.pulse(n, "blue", (t - s) / 0.9, k % 2 === 1, 0.1) }
      K.flush()

      // 노트북: 입력한 명령과 결과
      K.screen(({ say, type }) => {
        const cmd = (rows, s) => { let left = Math.floor(ramp(t, s[0], s[1]) * rows.join("").length * 1.001); rows.forEach((r, i) => { type(r.slice(0, Math.max(0, left)), 0.06, 0.16 + i * 0.2, i === 2 ? "green" : ""); left -= r.length }) }
        if (t < 18.6) cmd(["$ velero backup", "  create shop", "--snapshot-move-data"], TYPE)
        else if (t < BACK[0]) { if (t > 18.8) cmd(["$ kubectl delete", "  namespace shop"], [18.8, HIT]) }
        else cmd(["$ velero restore", "  create", "--from-backup shop"], BACK)
        const s = t < TYPE[1] + 0.6 ? null : t < TAKE ? ["정의 모으는 중", "blue"] : t < FILE ? ["스냅샷 만드는 중", "blue"] : t < SEND[0] ? ["정의 올리는 중", "blue"] : t < CLEAR ? ["데이터 옮기는 중", "blue"] : t < 18.6 ? ["백업 완료", "green"] : t < HIT + 0.6 ? null : t < BACK[0] ? ["shop 삭제됨", "hot"] : t < BACK[1] + 0.4 ? null : t < VOL[0] - 0.9 ? ["정의 읽는 중", "blue"] : t < POD[0] - 0.3 ? ["볼륨 되살리는 중", "blue"] : t < LIVE ? ["파드 만드는 중", "blue"] : ["복원 완료", "green"]
        if (s) say(s[0], 0.06, 0.84, s[1], 700)
      })
      const gone = t > HIT + 1.2
      PODS.forEach((p, i) => K.show(p, 1 - 0.75 * lost + 0.75 * ramp(t, POD[i] + 0.6, POD[i] + 1.2)))
      K.text("sg", gone && t < VOL[0] + 0.8 ? "볼륨도 지워짐" : t > TAKE + 0.8 && t < CLEAR + 0.4 ? "볼륨, 스냅샷" : "볼륨", gone && t < VOL[0] + 0.8 ? "hot" : "")
      K.text("fd", t > FILE + 1.8 ? "저장됨" : "없음", t > FILE + 1.8 ? "green" : ""); K.text("od", t > CLEAR - 0.8 ? "저장됨" : t > SEND[0] + GO ? "받는 중" : "없음", t > CLEAR - 0.8 ? "green" : "")
      AGENT.forEach((g, i) => { const up = t > SEND[i] && t < CLEAR - 0.6, dn = t > VOL[i] - 0.9 && t < POD[0] - 0.3; K.text("a" + (i + 1), up ? "올리는 중" : dn ? "내려받는 중" : "대기", up || dn ? "green" : "") })
    }
    return { layout, frame }
  },
})
