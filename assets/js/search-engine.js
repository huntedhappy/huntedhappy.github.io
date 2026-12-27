// 검색 계산. 화면이나 주소와는 상관없고, scripts/check.mjs의 검색 시험도 이 파일을 그대로 씁니다.
// 글이 백 편 남짓이라 색인을 만들지 않고 글 단위로 훑습니다. 그래서 검색어가 다른 문단에 나뉘어 있어도 찾습니다.
(root => {
  const norm = s => String(s).normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim()
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  // 앞쪽 필드일수록 점수가 높습니다: 제목 > 제품명 > 태그 > 오류 문구 > 설명 > 소제목 > 본문
  const SCORE = { title: 1000, product: 300, tag: 120, error: 100, desc: 60, head: 40, body: 10 }

  root.createSearch = data => {
    const groups = new Map()
    data.synonyms.forEach(g => { const list = g.map(norm); list.forEach(w => groups.set(w, list)) })
    const longest = Math.max(...[...groups.keys()].map(w => w.split(" ").length))

    const docs = data.docs.map(d => ({
      ...d,
      f: {
        title: norm(d.t), tag: norm(d.g.join(" | ")), error: norm(d.e.join(" | ")), desc: norm(d.d),
        product: norm(d.p.flatMap(id => data.products[id] || []).filter(Boolean).join(" | ")),
        head: norm(d.s.map(s => s.h).join(" | "))
      },
      body: d.s.map(s => norm(s.b))
    }))

    // 영문 짧은 말(tap, dr, acc)은 다른 낱말 속에서 걸리지 않게 낱말 처음에서만 찾습니다.
    const pattern = (word, exact) => {
      const latin = /^[a-z0-9]/.test(word), short = word.length <= 3
      const head = latin && (exact || short) ? "(?<![a-z0-9])" : ""
      const tail = /[a-z0-9]$/.test(word) && short && exact ? "(?![a-z])" : ""
      return head + esc(word) + tail
    }

    // "tanzu hub petclinic" -> [tanzu hub 묶음], [petclinic]. 긴 묶음부터 맞춥니다.
    const parse = query => {
      const words = norm(query).split(" ").filter(Boolean), out = []
      for (let i = 0; i < words.length;) {
        let n = Math.min(longest, words.length - i), hit
        while (n > 0 && !(hit = groups.get(words.slice(i, i + n).join(" ")))) n--
        const typed = hit ? words.slice(i, i + n).join(" ") : words[i]
        const source = (hit || [typed]).map(w => pattern(w, !!hit)).join("|")
        out.push({ typed, source, re: new RegExp(source, "u"), all: new RegExp(source, "gu"), own: new RegExp(pattern(typed, !!hit), "u") })
        i += hit ? n : 1
      }
      return out
    }

    const rate = (d, tokens, query) => {
      let total = 0
      for (const t of tokens) {
        let best = 0
        for (const k in d.f) if (SCORE[k] > best && t.re.test(d.f[k])) best = SCORE[k] + (t.own.test(d.f[k]) ? 5 : 0)
        const hits = best > SCORE.body + 10 ? 0 : d.body.reduce((n, b) => n + (b.match(t.all) || []).length, 0)
        if (!best && !hits) return 0
        total += best || SCORE.body + Math.min(hits, 10)
      }
      if (d.f.title === query) total += 3000
      else if (d.f.title.startsWith(query)) total += 400
      else if (tokens.length > 1 && d.f.title.includes(query)) total += 300
      return total
    }

    const excerpt = (text, tokens) => {
      const at = tokens.map(t => norm(text).search(t.re)).filter(i => i >= 0)
      const from = Math.max(0, (at.length ? Math.min(...at) : 0) - 40)
      return (from ? "… " : "") + text.slice(from, from + 170).trim() + (from + 170 < text.length ? " …" : "")
    }

    const matches = (d, tokens) => d.s
      .map(({ i: hash, h: head, b: text }, i) => ({ hash, head, text, i, n: tokens.filter(t => t.re.test(d.body[i])).length, h: tokens.filter(t => t.re.test(norm(head))).length }))
      .filter(s => s.n || s.h).sort((a, b) => b.n + b.h - a.n - a.h || a.i - b.i).slice(0, 3)
      .map(s => ({ route: d.u + (s.hash ? "#" + s.hash : ""), title: s.head, content: excerpt(s.text, tokens) }))

    const pass = (d, f, skip) =>
      (skip === "product" || !f.product || d.p.includes(f.product)) &&
      (skip === "type" || !f.type || d.y === f.type) &&
      (skip === "version" || !f.version || d.v.includes(f.version))

    const facet = (list, f, key, values, label) => {
      const n = new Map()
      list.filter(x => pass(x.d, f, key)).forEach(x => values(x.d).forEach(v => n.set(v, (n.get(v) || 0) + 1)))
      return [...n].map(([value, count]) => ({ value, count, label: label(value) }))
    }

    // filters: { product, type, version }. 검색어가 비어 있어도 거를 것이 있으면 그 목록을 돌려줍니다.
    return (query, filters = {}, limit = 30) => {
      const q = norm(query), tokens = parse(query)
      const list = docs.map(d => ({ d, score: tokens.length ? rate(d, tokens, q) : 1 })).filter(x => x.score > 0)
      const any = filters.product || filters.type || filters.version
      const shown = (tokens.length || any ? list.filter(x => pass(x.d, filters)) : [])
        .sort((a, b) => b.score - a.score || (a.d.m < b.d.m ? 1 : a.d.m > b.d.m ? -1 : 0))
      const ko = (a, b) => a.label.localeCompare(b.label, "ko", { numeric: true })
      const order = Object.keys(data.types)
      return {
        total: shown.length,
        pattern: tokens.map(t => t.source).join("|"),
        results: shown.slice(0, limit).map(({ d, score }) => ({
          route: d.u, title: d.t, score, kind: d.c || data.types[d.y] || "", description: d.d, versions: d.v,
          matches: tokens.length ? matches(d, tokens) : []
        })),
        facets: {
          product: facet(list, filters, "product", d => d.p, id => data.products[id][1] || data.products[id][0]).sort(ko),
          type: facet(list, filters, "type", d => d.y ? [d.y] : [], y => data.types[y]).sort((a, b) => order.indexOf(a.value) - order.indexOf(b.value)),
          version: facet(list, filters, "version", d => d.v, v => v).sort(ko)
        }
      }
    }
  }
})(globalThis)
