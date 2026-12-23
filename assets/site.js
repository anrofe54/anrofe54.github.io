'use strict';

const search = document.querySelector('#buscar');
if (search) {
  const selector = document.querySelector('#genero');
  const results = document.querySelector('#resultados');
  const empty = document.querySelector('#sin-resultados');
  const cards = [...document.querySelectorAll('#catalogo .species-card')];
  const clean = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  const genus = params.get('genero');
  if (genus && [...selector.options].some(option => option.value === genus)) {
    selector.value = genus;
  }
  function filter() {
    const words = clean(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const card of cards) {
      card.hidden = (selector.value && card.dataset.genus !== selector.value)
        || !words.every(word => clean(card.dataset.search).includes(word));
      if (!card.hidden) shown++;
    }
    results.textContent = shown + ' ' + (shown === 1 ? results.dataset.one : results.dataset.many);
    empty.hidden = shown > 0;
  }
  search.addEventListener('input', filter);
  selector.addEventListener('change', filter);
  document.querySelector('#quitar-filtros').addEventListener('click', () => {
    search.value = ''; selector.value = ''; filter(); search.focus();
  });
  document.querySelector('[data-filter]').hidden = false;
  filter();
}

const dialog = document.querySelector('#lightbox');
if (dialog && typeof dialog.showModal === 'function') {
  const img = document.querySelector('#photo-full');
  const caption = document.querySelector('#photo-caption');
  const position = document.querySelector('#photo-position');
  const buttons = [...dialog.querySelectorAll('[data-step]')];
  const links = [...document.querySelectorAll('a[data-gallery]')];
  let selected = [], index = 0, trigger;
  function show() {
    const link = selected[index];
    img.src = link.href;
    img.alt = link.dataset.caption;
    caption.textContent = link.dataset.caption;
    position.textContent = (index + 1) + ' / ' + selected.length;
    buttons[0].disabled = index === 0;
    buttons[1].disabled = index === selected.length - 1;
  }
  function move(delta) {
    const next = index + delta;
    if (next >= 0 && next < selected.length) { index = next; show(); }
  }
  for (const link of links) link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    trigger = link;
    selected = links.filter(a => a.dataset.gallery === link.dataset.gallery);
    index = selected.indexOf(link);
    show();
    dialog.showModal();
  });
  for (const b of buttons) b.addEventListener('click', () => move(Number(b.dataset.step)));
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); move(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  dialog.addEventListener('close', () => { img.removeAttribute('src'); trigger?.focus(); });
}

const siteSearch = document.querySelector('[data-site-search]');
if (siteSearch) {
  // The separate, deferred data script is ready by DOMContentLoaded.
  document.addEventListener('DOMContentLoaded', () => {
    const input = siteSearch.querySelector('#site-query');
    const count = siteSearch.querySelector('#site-count');
    const list = siteSearch.querySelector('.archive-list');
    const links = [...list.querySelectorAll('[data-key]')];
    const clean = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const words = s => clean(s).match(/[\p{L}\p{N}]+/gu) ?? [];
    const rows = window.TrufamaniaIndice?.[siteSearch.dataset.lang] ?? [];
    const items = links.map((link, order) => {
      const title = link.querySelector('.search-match-title')?.textContent ?? link.textContent;
      const aliases = (link.dataset.aliases ?? '').split('|').map(value => words(value).join(' ')).filter(Boolean);
      const searchable = [title, rows[Number(link.dataset.key)] ?? '', ...aliases].join(' ');
      return {
        link, order,
        badge: link.querySelector('.search-match-badge'),
        text: clean(searchable),
        wordText: ' ' + words(searchable).join(' ') + ' ',
        taxon: words(link.dataset.taxon || ''),
        aliases,
      };
    });
    function update() {
      const q = words(input.value);
      const phrase = q.join(' ');
      const [genus, epithet] = q;
      // Only treat it as a scientific name if it matches a known genus
      // and the start of an epithet. "Tuber cocina" stays a general search.
      const candidates = epithet ? items.filter(x =>
        x.taxon[0] === genus && x.taxon[1]?.startsWith(epithet)) : [];
      const binomial = candidates.length > 0;
      const complete = candidates.some(x => x.taxon[1] === epithet);
      const needle = binomial ? ' ' + genus + ' ' + epithet + (complete ? ' ' : '') : '';
      const ranked = items.map(i => {
        if (!q.every(word => i.text.includes(word))) return {i, score: 0};
        if (!binomial) return {i, score: phrase && i.aliases.includes(phrase) ? 2 : 1};
        if (!i.wordText.includes(needle)) return {i, score: 0};
        const name = i.taxon.join(' ');
        if (name === phrase) return {i, score: 4};
        if (i.taxon[0] === genus &&
            (complete ? i.taxon[1] === epithet : i.taxon[1]?.startsWith(epithet))) {
          return {i, score: name.startsWith(phrase) ? 3 : 2};
        }
        return {i, score: 1};
      });
      ranked.sort((a, b) => b.score - a.score || a.i.order - b.i.order);
      const first = ranked[0];
      // Highlight a clear taxonomic match, never a generic result or a tie.
      const best = binomial && first?.score >= 3 && first.score > (ranked[1]?.score ?? 0) ? first.i : null;
      let shown = 0;
      const order = document.createDocumentFragment();
      for (const {i, score} of ranked) {
        i.link.hidden = score === 0;
        i.link.classList.toggle('search-result-primary', i === best);
        if (i.badge) i.badge.hidden = i !== best;
        if (score) shown++;
        order.append(i.link);
      }
      list.append(order);
      count.textContent = shown ? shown + ' ' + siteSearch.dataset[shown === 1 ? 'one' : 'many'] : siteSearch.dataset.empty;
    }
    input.value = new URLSearchParams(location.search).get('q') || '';
    input.addEventListener('input', update);
    update();
  });
}

// The legal notice keeps its existing two language sections and old #english links.
(() => {
  const button = document.querySelector('[data-inline-language]');
  if (!button) return;
  const label = button.firstChild;
  const citeLink = document.querySelector('.site-footer a[href="privacidad.html#como-citar"]');
  const syncLanguage = () => {
    const hash = window.location.hash;
    const citation = hash === '#como-citar' || hash === '#how-to-cite';
    const english = hash === '#english' || hash === '#how-to-cite';
    button.setAttribute('href', citation ? (english ? '#como-citar' : '#how-to-cite') : (english ? '#espanol' : '#english'));
    if (citeLink) {
      citeLink.href = english ? 'privacidad.html#how-to-cite' : 'privacidad.html#como-citar';
      citeLink.textContent = english ? 'How to cite' : 'Cómo citar';
    }
    button.lang = english ? 'es' : 'en';
    button.hreflang = button.lang;
    label.nodeValue = english ? 'Español ' : 'English ';
  };
  syncLanguage();
  window.addEventListener('hashchange', syncLanguage);
})();
