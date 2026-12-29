// 구조 그림(data/pictures.yaml의 rows)의 3D 사진을 만드는 도구입니다. 사이트에는 올라가지 않습니다.
//   1. node scripts/scene-structure.mjs            (hugo가 PATH에 없으면 HUGO=경로를 앞에 붙입니다)
//   2. 브라우저로 http://127.0.0.1:1500/?go 열기    내용이 바뀐 그림만 새로 찍습니다. 한 그림에 약 2분 걸립니다.
// 결과는 assets/pics/structure(사진)와 data/structure.json(이름표와 선의 자리)에 저장됩니다.
// 사진을 새로 찍지 않으면 사이트에는 그 그림만 평면으로 나옵니다(layouts/_partials/picture.html).
import { createServer } from "node:http"
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const ROOT = resolve(import.meta.dirname, ".."), OUT = join(ROOT, "assets/pics/structure"), GEO = join(ROOT, "data/structure.json"), slash = (p) => p.replaceAll("\\", "/")
const text = (p) => readFileSync(join(ROOT, p), "utf8")

// YAML은 Hugo가 읽습니다. key는 picture.html에서 계산하는 값과 같아야 합니다.
const pictures = () => {
  const dir = mkdtempSync(join(tmpdir(), "structure-"))
  try {
    mkdirSync(join(dir, "layouts")); mkdirSync(join(dir, "data"))
    writeFileSync(join(dir, "data/pictures.yaml"), text("data/pictures.yaml"))
    writeFileSync(join(dir, "hugo.yaml"), 'baseURL: "http://x/"\ndisableKinds: [taxonomy, term, RSS, sitemap, "404", section, page]\n')
    writeFileSync(join(dir, "layouts/home.html"), '{{ $o := dict }}{{ range $k, $v := hugo.Data.pictures }}{{ with $v.rows }}{{ $o = merge $o (dict $k (dict "key" (. | jsonify | md5) "rows" .)) }}{{ end }}{{ end }}{{ $o | jsonify | safeHTML }}')
    execFileSync(process.env.HUGO || "hugo", ["--source", slash(dir), "--quiet"], { stdio: "inherit" })
    return JSON.parse(readFileSync(join(dir, "public/index.html"), "utf8"))
  } finally { rmSync(dir, { recursive: true, force: true }) }
}
const geo = () => (existsSync(GEO) ? JSON.parse(readFileSync(GEO, "utf8")) : {})
const icon = (n) => {
  for (const [d, e, t] of [["logo", "svg"], ["line", "svg"], ["logo", "png", "image/png"], ["logo", "jpg", "image/jpeg"], ["logo", "webp", "image/webp"]]) {
    const p = join(ROOT, "assets/pics", d, `${n}.${e}`); if (!existsSync(p)) continue
    if (t) return `data:${t};base64,` + readFileSync(p).toString("base64")
    // 크기가 없는 SVG도 같은 크기로 그려지게 합니다.
    const s = readFileSync(p, "utf8"), tag = s.match(/<svg[^>]*>/)[0], num = (k) => parseFloat(tag.match(new RegExp(`\\s${k}="([\\d.]+)`))?.[1])
    const vb = tag.match(/viewBox="([^"]+)"/)?.[1] || `0 0 ${num("width")} ${num("height")}`, [, , w, h] = vb.trim().split(/[ ,]+/).map(Number), m = Math.max(w, h)
    const fixed = tag.replace(/\s(width|height|viewBox)="[^"]*"/g, "").replace("<svg", `<svg viewBox="${vb}" width="${(w / m) * 400}" height="${(h / m) * 400}"${/xmlns=/.test(tag) ? "" : ' xmlns="http://www.w3.org/2000/svg"'}`)
    return "data:image/svg+xml;base64," + Buffer.from(s.slice(s.indexOf(tag)).replace(tag, fixed).replaceAll("currentColor", "#24435f")).toString("base64")
  }
  throw new Error("아이콘 파일이 없습니다: " + n)
}
// 서버, 스토리지, 스위치 모양과 재질은 scripts/scene-products.html 것을 그대로 씁니다.
const page = () => {
  const kit = text("scripts/scene-products.html"), cut = (a, b) => { const i = kit.indexOf(a), j = kit.indexOf(b, i); if (i < 0 || j < 0) throw new Error("scene-products.html에서 찾을 수 없습니다: " + a); return kit.slice(i, j) }
  const swap = (s, a, b) => { if (!s.includes(a)) throw new Error("scene-products.html이 바뀌었습니다: " + a); return s.replace(a, b) }
  let parts = cut("  // 랙 서버와 스토리지", "  const laptop = (z)")
  parts = swap(parts, "const ports = (z, w, h = 0.48, d = 1.5) => {", "const ports = (z, w, h = 0.48, d = 1.5, px = 0) => {")
  parts = swap(parts, "g.position.set(0, 0.06, z)", "g.position.set(px, 0.17 + Y, z)")
  parts = swap(parts, "g.position.set(x, y + 0.09, z)", "g.position.set(x, y + 0.24, z)")
  return text("scripts/scene-structure.html").replace("%IMPORTMAP%", () => kit.match(/<script type="importmap">.*?<\/script>/s)[0]).replace("%MATS%", () => cut("  const add = (g, m, x, y, z, p = S)", "  add(new T.PlaneGeometry(400, 400)")).replace("%PARTS%", () => parts)
}
const data = () => {
  const pics = pictures(), old = geo(), icons = {}
  const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") { if (v.i) for (const [k] of v.i) icons[k] ||= icon(k); (v.in || []).forEach(walk); walk(v.rev) } }
  for (const [n, p] of Object.entries(pics)) { walk(p.rows); p.old = old[n]?.key !== p.key }
  return JSON.stringify({ pics, icons })
}
createServer(async (q, r) => {
  const url = new URL(q.url, "http://x"), send = (b, t = "text/plain") => { r.writeHead(200, { "content-type": t + "; charset=utf-8", "cache-control": "no-store" }); r.end(b) }
  try {
    if (q.method === "POST") {
      const body = []; for await (const c of q) body.push(c)
      if (url.pathname === "/save") {
        const f = url.searchParams.get("f"); if (!/^[a-z0-9-]+\.webp$/.test(f)) throw new Error("파일 이름: " + f)
        mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, f), Buffer.concat(body))
      } else if (url.pathname === "/geo") {
        const all = geo(); all[url.searchParams.get("n")] = JSON.parse(Buffer.concat(body))
        writeFileSync(GEO, "{\n" + Object.keys(all).sort().map((k) => JSON.stringify(k) + ":" + JSON.stringify(all[k])).join(",\n") + "\n}\n")
      }
      return send("ok")
    }
    if (url.pathname === "/") return send(page(), "text/html")
    if (url.pathname === "/data.json") return send(data(), "application/json")
    if (/^\/[\w.]+\.(css|woff2)$/.test(url.pathname)) { r.writeHead(200, { "content-type": url.pathname.endsWith("css") ? "text/css" : "font/woff2" }); return r.end(readFileSync(join(ROOT, "static/fonts/pretendard", url.pathname.slice(1)))) } // 사이트 글꼴
    r.writeHead(404); r.end()
  } catch (e) { console.error(e); r.writeHead(500); r.end(String(e)) }
}).listen(1500, "127.0.0.1", () => console.log("http://127.0.0.1:1500/?go"))
