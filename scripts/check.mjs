// 빌드한 결과(public)를 검사합니다. 하나라도 걸리면 배포하지 않습니다.
//   hugo --gc --minify --printPathWarnings --panicOnWarning && node scripts/check.mjs
// 새 글을 올린 뒤 그 주소도 보존 대상에 넣으려면: node scripts/check.mjs --save
// YAML 문법, 제품 id, 상태, 시리즈, 동의어 같은 데이터 검사는 빌드할 때 layouts/_partials/check-data.html이 합니다.
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const HERE = fileURLToPath(new URL(".", import.meta.url))
const OUT = join(HERE, "..", process.argv.slice(2).find(a => !a.startsWith("--")) || "public")
const LIST = join(HERE, "urls.txt")
const SITE = "https://huntedhappy.github.io"

const problems = new Set()
const bad = (kind, text) => problems.add(kind + ": " + text)
const files = readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter(e => e.isFile())
  .map(e => join(e.parentPath, e.name).slice(join(OUT).length).replaceAll("\\", "/"))
const has = new Set(files)
const decode = s => { try { return decodeURIComponent(s) } catch { return s } }
const entity = s => s
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")

// HTML에서 태그와 속성만 뽑습니다. 줄인 HTML은 따옴표가 빠져 있을 수 있습니다.
const parse = html => {
  const tags = []
  html = html.replace(/<!--[\s\S]*?-->/g, "").replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, "$1")
  for (const [, name, rest] of html.matchAll(/<([a-z][a-z0-9-]*)((?:\s+[^\s=>"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?)*)\s*\/?>/gi)) {
    const at = {}
    for (const [, k, a, b, c] of rest.matchAll(/([^\s=>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+)))?/g)) at[k.toLowerCase()] = entity(a ?? b ?? c ?? "")
    tags.push([name.toLowerCase(), at])
  }
  return tags
}

const pages = new Map()
for (const f of files) if (f.endsWith(".html")) {
  const html = readFileSync(join(OUT, f), "utf8"), tags = parse(html)
  const refresh = tags.find(([n, a]) => n === "meta" && a["http-equiv"]?.toLowerCase() === "refresh")
  pages.set(f, {
    url: f.replace(/index\.html$/, ""), html, tags,
    to: refresh && refresh[1].content.replace(/^.*?url=/i, ""),
    ids: new Set(tags.flatMap(([, a]) => [a.id, a.name]).filter(Boolean)),
    canonical: tags.find(([n, a]) => n === "link" && a.rel === "canonical")?.[1].href
  })
}

// 1. 내부 링크, 그림, 영상, 글 안의 위치(#)
let links = 0
const media = new Set()
const file = path => [path, path.replace(/\/?$/, "/index.html")].find(p => has.has(p))
const visit = (page, ref, kind) => {
  if (!ref || /^(mailto|tel|data|javascript|blob):/i.test(ref)) return
  let u
  try { u = new URL(ref, SITE + page.url) } catch { return bad("잘못된 주소", page.url + " -> " + ref) }
  if (u.origin !== SITE) return
  links++
  const path = decode(u.pathname), target = file(path)
  if (!target) return bad(kind, page.url + " -> " + path)
  if (/\.(png|jpe?g|gif|webp|svg|mp4|webm)$/i.test(target)) media.add(target)
  const hash = decode(u.hash.slice(1)), dest = pages.get(target)
  if (hash && dest && !dest.to && !dest.ids.has(hash)) bad("없는 위치", page.url + " -> " + path + "#" + hash)
}
for (const page of pages.values()) {
  if (page.to) { visit(page, page.to, "옛 주소가 가리키는 글 없음"); continue }
  for (const [name, a] of page.tags) {
    const kind = /^(img|video|source)$/.test(name) ? "없는 그림이나 영상" : "없는 파일"
    visit(page, a.href, "끊긴 링크")
    for (const k of ["src", "poster", "data-zoom-src"]) visit(page, a[k], kind)
    if (a.srcset) a.srcset.split(/,\s+/).forEach(s => visit(page, s.trim().split(/\s+/)[0], kind))
    if (name === "img" && a.alt === undefined) bad("대체 텍스트 없음", page.url + " " + a.src)
    if (name === "video" && a.autoplay !== undefined) bad("영상 자동 재생", page.url)
    if (name === "video" && a.preload !== "none") bad("영상 preload가 none이 아님", page.url)
  }
  if (/ZgotmplZ|&lt;no value&gt;|<no value>/.test(page.html)) bad("템플릿이 깨진 자리", page.url)
}

// 2. 중복 URL: 대소문자만 다른 주소, 같은 대표 주소를 쓰는 두 페이지
const twice = (key, name, seen) => { if (seen.has(key)) bad("중복 URL", seen.get(key) + ", " + name); else seen.set(key, name) }
const lower = new Map(), canon = new Map()
files.forEach(f => twice(f.toLowerCase(), f, lower))
for (const p of pages.values()) if (!p.to && p.canonical) twice(p.canonical, p.url, canon)

// 3. 기존 URL 보존. 댓글(giscus)이 글 주소로 이어지므로 글 주소가 바뀌면 댓글도 끊깁니다.
const list = readFileSync(LIST, "utf8")
const saved = list.split(/\r?\n/).filter(l => l && !l.startsWith("#")).map(l => l.split("\t"))
let kept = 0
for (const [url, mode] of saved) {
  const path = url.replace(/\/$/, "/index.html"), page = pages.get(path)
  if (!has.has(path)) bad("사라진 기존 URL", url)
  else if (mode === "글" && page.to) bad("다른 주소로 옮겨진 글", url + " -> " + page.to)
  else if (mode === "글" && !/data-mapping"?[=,]\s*"?pathname|mapping:\s*"pathname"|["']data-mapping["']\s*,\s*["']pathname/.test(page.html)) bad("주소로 이어지는 댓글이 빠진 글", url)
  else kept++
}
const old = new Set(saved.map(([url]) => url))
const fresh = [...pages.values()].filter(p => p.url.endsWith("/") && !old.has(p.url))
if (process.argv.includes("--save") && fresh.length) {
  const isPost = p => p.tags.some(([, a]) => a["data-post"] !== undefined)
  writeFileSync(LIST, list.trimEnd() + "\n" + fresh.map(p => p.url + (isPost(p) ? "\t글" : "")).sort().join("\n") + "\n")
  console.log("보존 목록에 주소 " + fresh.length + "개를 더했습니다.")
}

// 4. 검색. 사이트가 쓰는 검색 파일과 검색 자료를 그대로 씁니다.
await import("../assets/js/search-engine.js")
let searches = 0
const data = files.filter(f => /^\/ko\.search-data.*\.json$/.test(f))
if (data.length !== 1) bad("검색 자료", "파일이 " + data.length + "개입니다")
else {
  const search = createSearch(JSON.parse(readFileSync(join(OUT, data[0]), "utf8")))
  const run = (q, f) => search(q, f, 1000).results.map(r => r.route)
  const test = (ok, text) => { searches++; if (!ok) bad("검색", text) }
  const same = (words, must) => {
    const found = words.map(w => run(w).sort().join(" "))
    words.forEach((w, i) => {
      test(found[i].split(" ").includes(must), w + "(으)로 " + must + "을 찾지 못함")
      if (i) test(found[i] === found[0], w + "의 결과가 " + words[0] + "의 결과와 다름")
    })
  }
  const first = (q, route) => { const got = run(q)[0]; test(got === route, q + "의 맨 앞 결과가 " + got + " (기대 " + route + ")") }
  same(["Kubernetes", "K8s", "쿠버네티스"], "/part2/kubernetes/k8s/")
  same(["GitLab", "깃랩"], "/part2/devops/git/")
  same(["TrueSource", "트루소스"], "/part1/licenses/")
  same(["Argo CD", "ArgoCD"], "/part2/devops/argo/")
  first("깃랩", "/part2/devops/git/")
  first("ArgoCD", "/part2/devops/argo/")
  first("Tanzu Hub petclinic", "/part1/tanzu-hub/")
  first("GPT PMBR size mismatch", "/part2/devops/harbor/")
  test(!run("없는말없는말").length, "없는 말에 결과가 나옴")
  const guides = run("tanzu", { type: "guide" }).length
  test(guides && guides < run("tanzu").length, "문서 유형으로 걸러지지 않음")
}

console.log(`페이지 ${pages.size}개, 내부 링크 ${links}개, 그림과 영상 ${media.size}개
보존할 기존 URL ${saved.length}개 중 ${kept}개 유지, 목록에 없는 새 주소 ${fresh.length}개
검색 시험 ${searches}개`)
if (problems.size) {
  console.error(`\n문제 ${problems.size}건\n` + [...problems].slice(0, 100).map(p => "- " + p).join("\n"))
  process.exit(1)
}
console.log("문제 없음")
