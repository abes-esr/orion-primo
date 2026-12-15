/*
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : ajoute le bloc de recherche externe Calames sur l'accueil et affiche un indicateur de chargement tant que les facettes latérales se chargent.
 * Fonctionnement technique : observe le DOM via MutationObserver/requestAnimationFrame, injecte #abes-calames-search sur /nde/home?vid=33CATESR_INST:TESTCAMPUSUI et gère le bandeau .abes-facet-status.
 */
/* ABES – recherche externe Calames*/
(function () {
  'use strict';
  function buildCalamesUrl(value) {
    const query = String(value || '').trim();
    if (!query) return null;
    return 'https://calames.abes.fr/pub/#resultats?fullText=' + encodeURIComponent(query) +
      '&typeIndex=sujet&typeIndex2=sujet&gff=0&opDate=sup&langue=0&technique=0&tri=pertinence&listEtab=0&from=1';
  }
  function isTargetHome(href) {
    const url = new URL(href);
    return url.pathname.replace(/\/$/, '') === '/nde/home' &&
      url.searchParams.get('vid') === '33CATESR_INST:TESTCAMPUSUI';
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { buildCalamesUrl, isTargetHome };
  }
  if (typeof document === 'undefined') return;
  const widgetId = 'abes-calames-search';
  function mount() {
    const current = document.getElementById(widgetId);
    if (!isTargetHome(window.location.href)) {
      if (current) current.remove();
      return;
    }
    if (current) return;
    const quickLinks = document.querySelector('nde-landing-quick-links');
    const anchor = quickLinks && quickLinks.closest('nde-landing-section-host');
    if (!anchor) return;
    const section = document.createElement('section');
    section.id = widgetId;
    section.setAttribute('aria-labelledby', 'abes-calames-title');
    section.innerHTML = '<h2 id="abes-calames-title">Chercher sur Calames</h2>' +
      '<p id="abes-calames-help">Archives et manuscrits de l’enseignement supérieur. Les résultats s’ouvrent dans un nouvel onglet.</p>' +
      '<form role="search" aria-label="Recherche dans Calames">' +
      '<label for="abes-calames-query">Mot(s) clé(s)</label>' +
      '<div class="abes-calames-controls"><input id="abes-calames-query" type="search" name="fullText" required ' +
      'placeholder="Ex. : Victor Hugo" aria-describedby="abes-calames-help" autocomplete="off">' +
      '<button type="submit">Chercher sur Calames</button></div></form>';
    const form = section.querySelector('form');
    const input = section.querySelector('input');
    input.addEventListener('input', function () { input.setCustomValidity(''); });
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      const url = buildCalamesUrl(input.value);
      if (!url) {
        input.setCustomValidity('Saisissez au moins un mot-clé.');
        input.reportValidity();
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    });
    anchor.insertAdjacentElement('afterend', section);
  }
  let pending = false;
  function scheduleMount() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () { pending = false; mount(); });
  }
  function start() {
    mount();
    new MutationObserver(scheduleMount).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('popstate', scheduleMount);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}());

;
(() => {
  const view = '33CATESR_INST:TESTCAMPUSUI';
  if (new URLSearchParams(location.search).get('vid') !== view) return;

  const status = document.createElement('div');
  status.className = 'abes-facet-status';
  status.setAttribute('role', 'status');
  const spinner = document.createElement('span');
  spinner.className = 'abes-facet-spinner';
  spinner.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  status.append(spinner, label);

  let frame;

  function isVisible(element) {
    return element && element.getClientRects().length > 0
      && getComputedStyle(element).visibility === 'visible'
      && !element.closest('[aria-hidden="true"], [inert]');
  }

  function isSidebarAnchor(element) {
    if (!isVisible(element)) return false;
    const { left, right } = element.getBoundingClientRect();
    return right > 0 && left < window.innerWidth;
  }

  function reconcile() {
    frame = undefined;
    const params = new URLSearchParams(location.search);
    if (!location.pathname.endsWith('/nde/search') || params.get('vid') !== view) {
      status.remove();
      return;
    }

    const panel = document.querySelector('nde-search-filters-side-nav');
    const skeleton = document.querySelector('nde-filters-skeleton');
    const sidebar = document.querySelector('.results-container.filters-slide-open .filters-nav');
    const noResults = document.querySelector('nde-search-no-results');
    const rendered = panel && Array.from(panel.querySelectorAll('nde-filters-group [id^="filter-group-label-"]'))
      .some(heading => heading.textContent.trim() && isVisible(heading));
    const loading = isSidebarAnchor(skeleton);
    const anchor = [loading ? skeleton : panel, sidebar].find(isSidebarAnchor);

    if (!anchor || (!loading && rendered) || isVisible(noResults)) {
      status.remove();
      return;
    }

    const language = params.get('lang') || document.documentElement.lang;
    const message = language.toLowerCase().startsWith('en')
      ? 'Loading filters…'
      : 'Chargement des filtres…';
    if (label.textContent !== message) label.textContent = message;
    if (!status.isConnected) document.body.append(status);
    const { left, top } = anchor.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - status.offsetWidth - 8);
    const maxTop = Math.max(8, window.innerHeight - status.offsetHeight - 8);
    status.style.left = Math.round(Math.min(maxLeft, Math.max(8, left))) + 'px';
    status.style.top = Math.round(Math.min(maxTop, Math.max(96, top))) + 'px';
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(reconcile);
  }

  window.addEventListener('popstate', schedule);
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, { capture: true, passive: true });
  new MutationObserver(records => {
    if (records.some(record => !status.contains(record.target))) schedule();
  }).observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'aria-hidden', 'inert', 'lang']
  });
  schedule();
})();
