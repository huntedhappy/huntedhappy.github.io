// 검색창. 테마(Hextra 0.13.0)의 search-dialog.js를 이어받아 아래를 바꿨습니다.
// - 제품, 문서 유형, 버전으로 거르기 / 검색어와 거르기를 주소에 남기기(?search=)
// - 자료를 불러오지 못한 것과 결과가 없는 것을 따로 안내
// - 단추나 고르기 칸에 있을 때와 한글 입력 상태에서도 Ctrl K가 동작
(function () {
  const PARAMS = { product: 'sp', type: 'st', version: 'sv' };
  const isMac = /iPad|iPhone|Macintosh/.test(navigator.userAgent);

  let dialog;
  let input;
  let resultsEl;
  let emptyEl;
  let statusEl;
  let viewportEl;
  let innerEl;
  let closeAnimationListener = null;
  let closeTimer = null;
  let collapseTimer = null;
  let errorEl;
  let selects = [];
  let leaving = false;
  let ticket = 0;

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    dialog = document.getElementById('hextra-search-dialog');
    if (!dialog) return;

    input = dialog.querySelector('.hextra-search-input');
    resultsEl = dialog.querySelector('.hextra-search-results');
    emptyEl = dialog.querySelector('[data-search-empty]');
    errorEl = dialog.querySelector('[data-search-error]');
    selects = Array.from(dialog.querySelectorAll('[data-filter-by]'));
    selects.forEach((el) => el.addEventListener('change', runSearch));
    dialog.querySelector('[data-search-retry]').addEventListener('click', runSearch);
    statusEl = dialog.querySelector('.hextra-search-status');
    viewportEl = dialog.querySelector('[data-search-viewport]');
    innerEl = dialog.querySelector('[data-search-inner]');

    if (isMac) {
      document.querySelectorAll('.hextra-search-trigger-kbd').forEach(el => {
        while (el.firstChild) el.removeChild(el.firstChild);
        const cmd = document.createElement('span');
        cmd.style.fontSize = '0.75rem';
        cmd.textContent = '⌘';
        el.appendChild(cmd);
        el.appendChild(document.createTextNode('K'));
      });
    }

    document.querySelectorAll('[data-search-open]').forEach(btn => {
      btn.addEventListener('click', () => openDialog());
    });

    const closeBtn = dialog.querySelector('[data-search-close]');
    if (closeBtn) closeBtn.addEventListener('click', () => closeDialog());

    document.addEventListener('keydown', handleGlobalKeyDown);

    input.addEventListener('input', runSearch);
    dialog.addEventListener('keydown', handleDialogKeyDown);

    // Click on backdrop closes the dialog.
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeDialog();
    });

    // Keep the previous query and results when reopening — only flip aria state.
    dialog.addEventListener('close', () => {
      input.setAttribute('aria-expanded', 'false');
      // 결과를 눌러 나갈 때는 주소를 남겨, 뒤로 돌아오면 검색창이 다시 열립니다.
      if (!leaving) writeURL('', {});
    });

    // Intercept the native Escape "cancel" so we can play the close animation.
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeDialog();
    });

    // Delegate result clicks so we can close the dialog on navigation.
    resultsEl.addEventListener('click', (e) => {
      const anchor = e.target.closest('a[role="option"]');
      if (!anchor || e.ctrlKey || e.metaKey || e.shiftKey) return;
      leaving = true;
      closeDialog();
    });

    // Hover updates selection like a standard command palette.
    resultsEl.addEventListener('mousemove', (e) => {
      const anchor = e.target.closest('a[role="option"]');
      if (anchor) setActiveOption(anchor, { scroll: false });
    });

    // Result anchors are in the Tab sequence; keep aria-selected in sync with
    // the focused option so the highlighted row matches keyboard focus.
    resultsEl.addEventListener('focusin', (e) => {
      const anchor = e.target.closest('a[role="option"]');
      if (anchor) setActiveOption(anchor, { scroll: false });
    });

    // Dialog-level keyboard handling keeps input and result navigation in sync.
    // Enter on focused result anchors falls through to native anchor activation.
    openFromURL();
    window.addEventListener('pageshow', (e) => { if (e.persisted) openFromURL(); });
  }

  function readFilters() {
    const out = {};
    selects.forEach((el) => { out[el.dataset.filterBy] = el.value; });
    return out;
  }

  function openFromURL() {
    const q = new URLSearchParams(location.search);
    if (!['search', 'sp', 'st', 'sv'].some((k) => q.get(k))) return;
    leaving = false;
    input.value = q.get('search') || '';
    selects.forEach((el) => {
      const value = q.get(PARAMS[el.dataset.filterBy]) || '';
      if (value && !Array.from(el.options).some((o) => o.value === value)) el.add(new Option(value, value));
      el.value = value;
    });
    openDialog();
    runSearch();
  }

  function writeURL(query, filters) {
    const url = new URL(location.href);
    const set = (k, v) => (v ? url.searchParams.set(k, v) : url.searchParams.delete(k));
    set('search', query);
    Object.keys(PARAMS).forEach((k) => set(PARAMS[k], filters[k]));
    if (url.href !== location.href) history.replaceState(history.state, '', url);
  }

  function fillFilters(facets) {
    selects.forEach((el) => {
      const value = el.value;
      const list = facets[el.dataset.filterBy];
      const options = [new Option('전체', '')].concat(list.map((x) => new Option(x.label + ' ' + x.count, x.value)));
      if (value && !list.some((x) => x.value === value)) options.push(new Option(value + ' 0', value));
      el.replaceChildren(...options);
      el.value = value;
      el.disabled = !list.length && !value;
    });
  }

  // 글을 쓰는 칸에서만 단축키를 막습니다. 검색창 안의 입력 칸은 막지 않습니다.
  function isEditableElement(element) {
    return !!element && element !== input && (element.matches('input, textarea') || element.isContentEditable);
  }

  function setActiveDescendant(id) {
    if (id) input.setAttribute('aria-activedescendant', id);
    else input.removeAttribute('aria-activedescendant');
  }

  function handleGlobalKeyDown(e) {
    const inEditable = isEditableElement(document.activeElement);

    if ((e.code === 'KeyK' || e.key === 'k') && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
      if (inEditable) return;
      e.preventDefault();
      // A dialog mid-dismiss is logically "closed" for toggle purposes — without
      // this, a rapid second Cmd+K is eaten by closeDialog's early-return.
      const isClosing = dialog.dataset.state === 'closing';
      if (dialog.open && !isClosing) closeDialog();
      else openDialog();
      return;
    }

    if (dialog.open) return;

    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (inEditable || document.activeElement?.tagName === 'SELECT') return;
      e.preventDefault();
      openDialog();
    }
  }

  function openDialog() {
    // Mid-dismiss? Cancel the close animation and stay open — the in animation
    // re-plays so the dialog visibly snaps back instead of completing the fade.
    if (dialog.open && dialog.dataset.state === 'closing') {
      cancelClose();
      input.focus();
      input.select();
      return;
    }
    if (dialog.open) return;
    leaving = false;
    dialog.showModal();
    if (input.value.trim() || selects.some((el) => el.value)) runSearch();
    input.setAttribute('aria-expanded', 'true');
    // showModal autofocuses the first focusable element, but be explicit.
    // Select existing query so typing immediately replaces it.
    requestAnimationFrame(() => {
      input.focus();
      input.select();
    });
    window.hextraSearch.preload()
      .then(() => { if (!input.value.trim() && !selects.some((el) => el.value)) return window.hextraSearch.search('', {}).then((r) => fillFilters(r.facets)); })
      .catch(() => {});
  }

  function cancelClose() {
    if (closeAnimationListener) {
      dialog.removeEventListener('animationend', closeAnimationListener);
      closeAnimationListener = null;
    }
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
    delete dialog.dataset.state;
  }

  function closeDialog() {
    if (!dialog.open || dialog.dataset.state === 'closing') return;
    // 닫히는 동안 다른 조작을 해도 검색어가 주소에 남지 않게 바로 지웁니다.
    if (!leaving) writeURL('', {});
    cancelCollapse();

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      dialog.close();
      return;
    }

    dialog.dataset.state = 'closing';
    const finalize = () => {
      if (closeTimer !== null) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (closeAnimationListener) {
        dialog.removeEventListener('animationend', closeAnimationListener);
        closeAnimationListener = null;
      }
      if (dialog.dataset.state === 'closing') {
        delete dialog.dataset.state;
        dialog.close();
      }
    };
    // The backdrop animation is the longest — wait for it so neither layer
    // gets cut off when the dialog is removed from the top layer.
    closeAnimationListener = (e) => {
      if (e.animationName !== 'hextra-search-backdrop-out') return;
      finalize();
    };
    dialog.addEventListener('animationend', closeAnimationListener);
    // animationend on ::backdrop doesn't bubble reliably across browsers
    // (Firefox in particular); force-close shortly after the 300ms animation
    // so the dialog can't get stranded.
    closeTimer = setTimeout(finalize, 400);
  }

  function setViewportExpanded(expanded) {
    if (!viewportEl) return;
    viewportEl.dataset.expanded = expanded ? 'true' : 'false';
  }

  function cancelCollapse() {
    if (collapseTimer !== null) {
      clearTimeout(collapseTimer);
      collapseTimer = null;
    }
  }

  function clearResults() {
    while (resultsEl.firstChild) resultsEl.removeChild(resultsEl.firstChild);
  }

  function handleDialogKeyDown(e) {
    const anchor = e.target.closest('a[role="option"]');
    const fromInput = e.target === input;
    if (!fromInput && !anchor) return;

    // During IME composition the user is still selecting a candidate; Enter
    // commits the candidate (not the result), arrow keys cycle candidates.
    if (fromInput && (e.isComposing || e.keyCode === 229)) return;

    const focusResults = !!anchor;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        moveSelection(1, { current: anchor, focus: focusResults });
        break;
      case 'ArrowUp':
        e.preventDefault();
        moveSelection(-1, { current: anchor, focus: focusResults });
        break;
      case 'Home': {
        const all = getOptions();
        if (!all.length) return;
        e.preventDefault();
        selectOption(all[0], { focus: focusResults });
        break;
      }
      case 'End': {
        const all = getOptions();
        if (!all.length) return;
        e.preventDefault();
        selectOption(all[all.length - 1], { focus: focusResults });
        break;
      }
      case 'Enter': {
        if (!fromInput) return;
        const opt = getActiveOption();
        if (!opt) return;
        e.preventDefault();
        opt.click();
        break;
      }
      case 'Escape':
        // input[type=search] clears its value on Escape and swallows the event,
        // so close the dialog explicitly here.
        e.preventDefault();
        closeDialog();
        break;
    }
  }

  function getOptions() {
    return Array.from(resultsEl.querySelectorAll('a[role="option"]'));
  }

  function getActiveOption() {
    return resultsEl.querySelector('a[aria-selected="true"]');
  }

  function setActiveOption(el, opts) {
    const scroll = !opts || opts.scroll !== false;
    getOptions().forEach((o) => {
      o.setAttribute('aria-selected', o === el ? 'true' : 'false');
    });
    if (el) {
      setActiveDescendant(el.id);
      if (scroll) el.scrollIntoView({ block: 'nearest' });
    } else {
      setActiveDescendant();
    }
  }

  function focusOption(el) {
    setActiveOption(el, { scroll: false });
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  }

  function selectOption(el, opts) {
    if (opts && opts.focus) focusOption(el);
    else setActiveOption(el);
  }

  function moveSelection(delta, opts) {
    const options = getOptions();
    if (!options.length) return;
    const current = (opts && opts.current) || getActiveOption();
    let i = options.indexOf(current);
    if (i === -1) {
      i = delta > 0 ? 0 : options.length - 1;
    } else {
      i = (i + delta + options.length) % options.length;
    }
    selectOption(options[i], opts);
  }

  async function runSearch(e) {
    if (e && e.isComposing) return;

    const query = input.value.trim();
    const filters = readFilters();
    const mine = ++ticket;
    if (dialog.open) writeURL(query, filters);
    if (!query && !Object.values(filters).some(Boolean)) {
      errorEl.hidden = true;
      setActiveDescendant();
      statusEl.textContent = '';
      window.hextraSearch.search('', {}).then((r) => { if (mine === ticket) fillFilters(r.facets); }).catch(() => {});
      setViewportExpanded(false);
      // Defer DOM clear until the viewport finishes collapsing — otherwise the
      // results vanish first and the viewport snaps to the inner padding before
      // animating the last few pixels to 0.
      cancelCollapse();
      collapseTimer = setTimeout(() => {
        collapseTimer = null;
        clearResults();
        if (emptyEl) emptyEl.hidden = true;
      }, 250);
      return;
    }
    let found;
    try {
      found = await window.hextraSearch.search(query, filters);
    } catch (err) {
      if (mine !== ticket) return;
      console.warn('[search]', err);
      cancelCollapse();
      clearResults();
      setActiveDescendant();
      emptyEl.hidden = true;
      errorEl.hidden = false;
      statusEl.textContent = '검색 자료를 불러오지 못했습니다.';
      setViewportExpanded(true);
      return;
    }
    // 기다리는 동안 검색어나 거르기가 바뀌었으면 버립니다.
    if (mine !== ticket) return;
    errorEl.hidden = true;
    fillFilters(found.facets);
    renderResults(found.results, found.pattern, found.total);
  }

  function appendHighlightedText(container, text, query) {
    if (!text) return;
    if (!query) {
      container.textContent = text;
      return;
    }
    const regex = new RegExp(query, 'giu');
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        container.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const span = document.createElement('span');
      span.className = 'hextra-search-match';
      span.textContent = match[0];
      container.appendChild(span);
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) {
      container.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function renderResults(results, query, total) {
    cancelCollapse();
    clearResults();
    if (innerEl) innerEl.scrollTop = 0;

    if (!results.length) {
      if (emptyEl) emptyEl.hidden = false;
      if (statusEl) statusEl.textContent = '검색 결과가 없습니다.';
      setActiveDescendant();
      setViewportExpanded(true);
      return;
    }

    if (emptyEl) emptyEl.hidden = true;

    const fragment = document.createDocumentFragment();
    let isFirstOption = true;
    let optionCount = 0;
    for (let i = 0; i < results.length; i++) {
      const result = results[i];

      const li = document.createElement('li');
      li.setAttribute('role', 'presentation');

      const link = document.createElement('a');
      link.id = 'search-opt-' + optionCount;
      link.href = result.route;
      link.setAttribute('role', 'option');
      link.setAttribute('aria-selected', isFirstOption ? 'true' : 'false');
      isFirstOption = false;
      optionCount++;

      const parts = [result.kind, (result.versions || []).join(', ')].filter(Boolean);
      if (parts.length) {
        const crumb = document.createElement('div');
        crumb.className = 'hextra-search-crumb';
        crumb.textContent = parts.join(' · ');
        link.appendChild(crumb);
      }

      const title = document.createElement('div');
      title.className = 'hextra-search-title';
      appendHighlightedText(title, result.title, query);
      link.appendChild(title);
      if (!result.matches.length && result.description) {
        const desc = document.createElement('div');
        desc.className = 'hextra-search-excerpt';
        appendHighlightedText(desc, result.description, query);
        link.appendChild(desc);
      }

      li.appendChild(link);
      fragment.appendChild(li);

      for (let j = 0; j < result.matches.length; j++) {
        const match = result.matches[j];
        const hasExcerpt = match.content && match.content !== match.title;
        if (match.title === result.title && !hasExcerpt) continue;

        const excerptLi = document.createElement('li');
        excerptLi.setAttribute('role', 'presentation');
        excerptLi.classList.add('hextra-search-child');

        const excerptLink = document.createElement('a');
        excerptLink.id = 'search-opt-' + optionCount;
        excerptLink.href = match.route;
        excerptLink.setAttribute('role', 'option');
        excerptLink.setAttribute('aria-selected', isFirstOption ? 'true' : 'false');
        isFirstOption = false;
        optionCount++;

        const label = hasExcerpt ? `${match.title} - ${match.content}` : match.title;
        if (label) excerptLink.setAttribute('aria-label', label);

        if (match.title && match.title !== result.title) {
          const title = document.createElement('div');
          title.className = 'hextra-search-title';
          appendHighlightedText(title, match.title, query);
          excerptLink.appendChild(title);
        }

        if (hasExcerpt) {
          const excerpt = document.createElement('div');
          excerpt.className = 'hextra-search-excerpt';
          appendHighlightedText(excerpt, match.content, query);
          excerptLink.appendChild(excerpt);
        }

        excerptLi.appendChild(excerptLink);
        fragment.appendChild(excerptLi);
      }
    }
    resultsEl.appendChild(fragment);

    const firstOption = resultsEl.querySelector('a[role="option"]');
    setActiveDescendant(firstOption && firstOption.id);

    statusEl.textContent = total > results.length ? '글 ' + total + '건 중 ' + results.length + '건' : '글 ' + total + '건';

    setViewportExpanded(true);
  }
})();
