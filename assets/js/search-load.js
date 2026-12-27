// 검색 자료를 처음 검색할 때 한 번만 받습니다. 받지 못하면 기억해 두지 않아 다시 시도할 수 있습니다.
(() => {
  let ready = null
  const load = () => ready ||= fetch({{ .url | jsonify }})
    .then(r => r.ok ? r.json() : Promise.reject(new Error("검색 자료 응답 " + r.status)))
    .then(createSearch)
    .catch(e => { ready = null; throw e })
  window.hextraSearch = { preload: load, search: async (query, filters) => (await load())(query, filters) }
})()
