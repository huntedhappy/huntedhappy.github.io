// 주제별 탐색, 구성도 탭, 목록 거르기, 글 화면의 단추, 북마크. 없어도 내용은 모두 볼 수 있습니다.
(() => {
  const wide = matchMedia("(min-width: 900px)")
  const move = (list, e, cols) => {
    const i = list.indexOf(document.activeElement)
    const next = { ArrowDown: i + 1, ArrowUp: i - 1, ArrowRight: cols ? i + 1 : null, ArrowLeft: cols ? i - 1 : null, Home: 0, End: list.length - 1 }[e.key]
    if (i < 0 || next == null) return null
    e.preventDefault()
    const el = list[(next + list.length) % list.length]
    el.focus()
    return el
  }

  document.querySelectorAll("[data-explore]").forEach(box => {
    const tabs = [...box.querySelectorAll(".ex-tab")]
    const set = (tab, open) => {
      tab.setAttribute("aria-expanded", open)
      document.getElementById(tab.getAttribute("aria-controls")).classList.toggle("on", open)
    }
    const pick = (tab, save) => {
      tabs.forEach(t => set(t, t === tab))
      if (save) history.replaceState(null, "", "#" + tab.dataset.id)
    }
    tabs.forEach(tab => tab.addEventListener("click", () => {
      // 좁은 화면에서는 접었다 폅니다. 넓은 화면에서는 늘 하나가 열려 있습니다.
      if (!wide.matches && tab.getAttribute("aria-expanded") === "true") return set(tab, false)
      pick(tab, true)
      if (!wide.matches && tab.getBoundingClientRect().top < 64) tab.scrollIntoView({ block: "start" })
    }))
    box.addEventListener("keydown", e => {
      const t = e.target.closest(".ex-tab") && move(tabs, e)
      if (t && wide.matches) pick(t, true)
    })
    wide.addEventListener("change", () => {
      if (wide.matches && !tabs.some(t => t.getAttribute("aria-expanded") === "true")) pick(tabs[0])
    })
    const saved = tabs.find(t => "#" + t.dataset.id === location.hash)
    if (saved) pick(saved)
  })

  document.querySelectorAll("[data-tabs]").forEach(box => {
    const tabs = [...box.querySelectorAll("[role=tab]")]
    const pick = (tab, save) => {
      tabs.forEach(t => {
        const on = t === tab
        t.setAttribute("aria-selected", on)
        t.tabIndex = on ? 0 : -1
        document.getElementById(t.getAttribute("aria-controls")).classList.toggle("on", on)
      })
      if (save) history.replaceState(null, "", "#" + tab.getAttribute("aria-controls"))
    }
    tabs.forEach(t => t.addEventListener("click", () => pick(t, true)))
    box.addEventListener("keydown", e => {
      const t = e.target.closest("[role=tab]") && move(tabs, e, true)
      if (t) pick(t, true)
    })
    const fromHash = () => {
      const t = tabs.find(t => "#" + t.getAttribute("aria-controls") === location.hash)
      if (t) { pick(t); box.scrollIntoView({ block: "start" }) }
    }
    addEventListener("hashchange", fromHash)
    fromHash()
  })

  // 고른 값을 주소에 남겨 그대로 공유할 수 있게 합니다. 빈 값은 지웁니다.
  const params = () => new URLSearchParams(location.search)
  const share = values => {
    const url = new URL(location.href)
    for (const k in values) values[k] ? url.searchParams.set(k, values[k]) : url.searchParams.delete(k)
    if (url.href !== location.href) history.replaceState(history.state, "", url)
  }
  const press = (buttons, on) => buttons.forEach(b => b.setAttribute("aria-pressed", b === on))
  const pressed = (buttons, key) => buttons.find(b => b.getAttribute("aria-pressed") === "true")?.dataset[key] || ""

  // 제품, 문제 해결, 명령어 목록: ?q= 검색어, ?f= 구분
  document.querySelectorAll("[data-filter]").forEach(box => {
    const buttons = [...box.querySelectorAll("[data-f]")]
    const query = box.querySelector("[data-q]")
    const items = [...box.querySelectorAll("[data-k]")]
    const run = () => {
      const key = pressed(buttons, "f")
      const words = query ? query.value.normalize("NFC").toLowerCase().split(/\s+/).filter(Boolean) : []
      items.forEach(li => {
        li.hidden = !((!key || li.dataset.k.split(" ").includes(key)) && words.every(q => li.dataset.t.includes(q)))
      })
      box.querySelectorAll("[data-group]").forEach(g => { g.hidden = !g.querySelector("[data-k]:not([hidden])") })
      box.querySelector(".fnone").hidden = items.some(li => !li.hidden)
      share({ q: query?.value.trim(), f: key })
    }
    const p = params(), on = buttons.find(b => b.dataset.f === (p.get("f") || ""))
    if (on) press(buttons, on)
    if (query) query.value = p.get("q") || ""
    buttons.forEach(b => b.addEventListener("click", () => { press(buttons, b); run() }))
    if (query) query.addEventListener("input", run)
    if (p.get("q") || p.get("f")) run()
  })

  // 글 목록: ?sort=updated, ?type=, ?topic=
  document.querySelectorAll("[data-posts]").forEach(box => {
    const limit = +box.dataset.limit || Infinity
    const sorts = [...box.querySelectorAll("[data-sort]")], topics = [...box.querySelectorAll("[data-f]")]
    const type = box.querySelector("[data-type]:is(select)"), years = box.querySelector("[data-years]")
    const items = [...box.querySelectorAll("li[data-date]")]
    const run = () => {
      const sort = pressed(sorts, "sort"), topic = pressed(topics, "f"), by = sort ? "mod" : "date"
      const list = items.filter(li => (!type.value || li.dataset.type === type.value) && (!topic || li.dataset.k.split(" ").includes(topic)))
        .sort((a, b) => b.dataset[by].localeCompare(a.dataset[by]) || b.dataset.date.localeCompare(a.dataset.date))
      const show = new Set(list.slice(0, limit))
      box.classList.toggle("by-mod", !!sort)
      items.forEach(li => { li.hidden = !show.has(li) })
      if (years) {
        const groups = new Map()
        list.forEach(li => { const y = li.dataset[by].slice(0, 4) || "날짜 없음"; groups.has(y) || groups.set(y, []); groups.get(y).push(li) })
        years.replaceChildren(...[...groups].map(([y, lis]) => {
          const s = document.createElement("section"), h = document.createElement("h2"), ul = document.createElement("ul")
          s.className = "year"; ul.className = "prows"; h.textContent = sort && y !== "날짜 없음" ? y + "년에 수정" : y
          ul.append(...lis); s.append(h, ul)
          return s
        }))
      } else {
        list.forEach(li => li.parentNode.append(li))
        box.querySelectorAll("ul").forEach(ul => { ul.hidden = !ul.querySelector("li:not([hidden])") })
      }
      box.querySelector(".fnone").hidden = list.length > 0
      share({ sort, type: type.value, topic })
    }
    const p = params()
    const set = (buttons, key, value) => { const b = buttons.find(b => b.dataset[key] === value); if (b) press(buttons, b) }
    set(sorts, "sort", p.get("sort") || ""); set(topics, "f", p.get("topic") || "")
    if ([...type.options].some(o => o.value === p.get("type"))) type.value = p.get("type")
    sorts.concat(topics).forEach(b => b.addEventListener("click", () => { press(sorts.includes(b) ? sorts : topics, b); run() }))
    type.addEventListener("change", run)
    if (p.get("sort") || p.get("type") || p.get("topic")) run()
  })

  // 북마크와 최근 읽은 글: 이 브라우저의 localStorage에만 둡니다. 저장이 막혀 있으면 조용히 넘어갑니다.
  const store = {
    get: k => { try { const v = JSON.parse(localStorage.getItem("notes-" + k)); return Array.isArray(v) ? v.filter(x => x && typeof x.u === "string" && /^\/(?!\/)/.test(x.u) && x.t) : [] } catch { return [] } },
    set: (k, v) => { try { localStorage.setItem("notes-" + k, JSON.stringify(v)); return true } catch { return false } }
  }
  const today = () => new Date().toLocaleDateString("sv-SE")
  const copy = async (text, button, label) => {
    const el = button.querySelector("span") || button, before = el.dataset.label ||= el.textContent
    let ok = true
    try { await navigator.clipboard.writeText(text) } catch { ok = false }
    el.textContent = ok ? label : "복사 안 됨"
    clearTimeout(button.timer)
    button.timer = setTimeout(() => { el.textContent = before }, 1600)
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-copy]")
    if (b) copy(b.dataset.copy, b, "복사됨")
  })

  const post = document.querySelector("[data-post]")
  if (post) {
    const me = { u: post.dataset.post, t: post.dataset.title }
    store.set("recent", [{ ...me, d: today() }, ...store.get("recent").filter(x => x.u !== me.u)].slice(0, 20))
    const link = post.querySelector("[data-copy-link]"), mark = post.querySelector("[data-mark]")
    link.addEventListener("click", () => copy(link.dataset.copyLink, link, "복사됨"))
    const paint = () => {
      const on = store.get("marks").some(x => x.u === me.u)
      mark.setAttribute("aria-pressed", on)
      mark.querySelector("span").textContent = on ? "북마크됨" : "북마크"
    }
    mark.addEventListener("click", () => {
      const list = store.get("marks"), rest = list.filter(x => x.u !== me.u)
      const ok = store.set("marks", rest.length < list.length ? rest : [{ ...me, d: today() }, ...rest])
      paint()
      if (!ok) mark.querySelector("span").textContent = "저장 안 됨"
    })
    paint()
    addEventListener("storage", paint)
    addEventListener("pageshow", paint)
  }

  // 읽기 진행률
  const body = document.querySelector("[data-read]")
  if (body) {
    const bar = document.createElement("div")
    bar.className = "rp"
    bar.setAttribute("role", "progressbar")
    bar.setAttribute("aria-label", "읽은 정도")
    bar.append(document.createElement("i"))
    document.querySelector(".hextra-nav-container").append(bar)
    let wait = false
    const draw = () => {
      wait = false
      const r = body.getBoundingClientRect(), view = innerHeight - 64
      const n = Math.min(1, Math.max(0, (64 - r.top) / Math.max(1, r.height - view)))
      bar.firstChild.style.transform = "scaleX(" + n + ")"
      bar.setAttribute("aria-valuenow", Math.round(n * 100))
    }
    const ask = () => { if (!wait) { wait = true; requestAnimationFrame(draw) } }
    addEventListener("scroll", ask, { passive: true })
    addEventListener("resize", ask)
    new ResizeObserver(ask).observe(body)
    draw()
  }

  // 긴 코드 접기
  document.querySelectorAll(".fold-b").forEach(b => b.addEventListener("click", () => {
    const box = b.parentNode, open = box.classList.toggle("open")
    b.setAttribute("aria-expanded", open)
    b.textContent = open ? "접기" : b.dataset.n + "줄 모두 펼치기"
    if (!open && box.getBoundingClientRect().top < 64) box.scrollIntoView({ block: "start" })
  }))

  // 확대한 그림의 원본 열기
  const full = document.createElement("a")
  full.className = "zoom-src"
  full.target = "_blank"
  full.rel = "noopener"
  full.textContent = "원본 열기"
  full.hidden = true
  document.addEventListener("medium-zoom:open", e => {
    full.href = e.target.dataset.zoomSrc || e.target.src
    full.hidden = false
    full.isConnected || document.body.append(full)
  }, true)
  document.addEventListener("medium-zoom:close", () => { full.hidden = true }, true)

  // 보관함
  const row = (x, key, redraw) => {
    const li = document.createElement("li"), a = document.createElement("a"), t = document.createElement("time")
    a.href = x.u; a.textContent = x.t; t.textContent = x.d || ""
    li.append(a, t)
    if (redraw) {
      const b = document.createElement("button")
      b.type = "button"; b.className = "lnk"; b.textContent = "지우기"; b.setAttribute("aria-label", x.t + " 지우기")
      b.addEventListener("click", () => { store.set(key, store.get(key).filter(y => y.u !== x.u)); redraw() })
      li.append(b)
    }
    return li
  }
  const saved = document.querySelector("[data-saved]")
  if (saved) {
    const draw = () => ["marks", "recent"].forEach(key => {
      const list = store.get(key)
      saved.querySelector(`[data-list=${key}]`).replaceChildren(...list.map(x => row(x, key, draw)))
      saved.querySelector(`[data-empty=${key}]`).hidden = list.length > 0
      saved.querySelector(`[data-clear=${key}]`).hidden = !list.length
    })
    saved.querySelectorAll("[data-clear]").forEach(b => b.addEventListener("click", () => { store.set(b.dataset.clear, []); draw() }))
    addEventListener("storage", draw)
    addEventListener("pageshow", draw)
    draw()
  }
  const cont = document.querySelector("[data-continue]")
  if (cont) {
    const draw = () => {
      const marks = store.get("marks"), list = [...store.get("recent").slice(0, 4), ...marks.slice(0, 4)]
      const seen = new Set(), show = list.filter(x => !seen.has(x.u) && seen.add(x.u)).slice(0, 6)
      cont.querySelector("ul").replaceChildren(...show.map(x => { const li = document.createElement("li"), a = document.createElement("a"); a.href = x.u; a.textContent = x.t; li.append(a); return li }))
      cont.hidden = !show.length
    }
    addEventListener("pageshow", draw)
    draw()
  }
})()

// 카드 목록의 한 줄 개수. 카드가 적으면 넓게, 많으면 좁게 놓고, 마지막 줄에 한두 장만 남는 배치를 피합니다.
{
  const MIN = { gcards: 272, pcards: 296, tcards: 340, clist: 288 }
  const fit = (list) => {
    const n = [...list.children].filter((li) => !li.hidden).length, w = list.clientWidth, panel = list.closest(".ex-panel"); if (!n || !w) return
    const min = panel ? 240 : MIN[Object.keys(MIN).find((k) => list.classList.contains(k))], max = Math.max(1, Math.floor((w + 12) / (min + 12)))
    let best = Math.min(n, max), score = 9
    // 칸 안에서 높이를 채우는 목록은 여섯 장을 3개씩 두 줄처럼 고르게 나눕니다.
    if (panel && n > 2) best = Math.min(max, Math.ceil(n / 2))
    else if (n > max) for (let c = max; c >= Math.max(1, Math.ceil(max * 0.6)); c--) { const s = c / (n % c || c); if (s < score - 0.01) { score = s; best = c } }
    list.style.setProperty("--c", best)
  }
  const lists = document.querySelectorAll(".gcards,.pcards,.tcards,.clist"), size = new ResizeObserver((all) => all.forEach((e) => fit(e.target)))
  for (const list of lists) { fit(list); size.observe(list); new MutationObserver(() => fit(list)).observe(list, { subtree: true, childList: true, attributeFilter: ["hidden"] }) }
}
