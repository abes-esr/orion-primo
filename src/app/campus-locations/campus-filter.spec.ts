import { CampusLocationsController } from './campus-locations.controller';

describe('Filtre campus stable sur les vraies lignes du contrôleur', () => {
  let root: HTMLElement;
  let controller: CampusLocationsController;
  let css: HTMLStyleElement;
  let previousUrl: string;
  const inha = "Institut national d'histoire de l'art";
  const names = ['Avignon Université : BU Maurice Agulhon', inha + " : Archives de la critique d'art", inha + ' : INHA'];
  const rowHtml = (title: string) => '<nde-location><button class="title"><span class="getit-library-title">' + title + '</span></button><button class="native-details">Détails</button></nde-location>';
  const fixture = (titles = names) => {
    root.innerHTML = '<div class="getit-locations-filter-bar"><button class="getit-filter-button">Filtrer par</button><nde-expand-collapse><button>Tout afficher</button></nde-expand-collapse></div><nde-locations-filter><button>Filtre bibliothèque</button></nde-locations-filter><nde-locations-container><cdk-accordion class="locations-accordion">' + titles.map(rowHtml).join('') + '</cdk-accordion></nde-locations-container>';
  };
  const select = () => root.querySelector<HTMLSelectElement>('.abes-campus-filter select');
  const choose = (value: string) => {
    const el = select();
    if (el) { el.value = value; el.dispatchEvent(new Event('change', { bubbles: true })); }
  };
  const options = () => Array.from(select()?.options || []).map(o => o.value);
  const visible = () => Array.from(root.querySelectorAll<HTMLElement>('nde-location')).filter(r => !r.hidden && getComputedStyle(r).display !== 'none');
  const settle = () => new Promise(resolve => setTimeout(resolve, 80));
  beforeAll(async () => {
    css = document.createElement('style');
    css.textContent = await (await fetch('/assets/css/custom.css')).text();
    document.head.append(css);
  });
  afterAll(() => css.remove());
  beforeEach(() => { previousUrl = location.href; root = document.createElement('nde-get-it'); document.body.append(root); controller = new CampusLocationsController(); fixture(); });
  afterEach(() => { controller.destroy(); root.remove(); history.replaceState(null, '', previousUrl); });

  it('propose une seule option INHA et conserve les deux bibliothèques au choix du campus', () => {
    controller.start(root);
    expect(select()).withContext('Le sélecteur campus doit exister').not.toBeNull();
    expect(options()).toEqual(['', 'Avignon Université', inha]);
    choose(inha);
    expect(visible().map(e => e.querySelector('.abes-campus-label')?.textContent)).toEqual(["Archives de la critique d'art", 'INHA']);
    expect(root.querySelectorAll('.abes-campus-toggle').length).toBe(1);
    expect(root.querySelector('.abes-campus-toggle')?.textContent).toContain('(2)');
  });
  it('permet de passer de Avignon à INHA sans effacer et sans réduire la liste de choix', () => {
    controller.start(root);
    choose('Avignon Université');
    expect(options()).toEqual(['', 'Avignon Université', inha]);
    expect(visible().length).toBe(1);
    choose(inha);
    expect(options()).toEqual(['', 'Avignon Université', inha]);
    expect(visible().length).toBe(2);
    choose('Avignon Université');
    expect(visible().length).toBe(1);
  });
  it('replie tous les campus visités au retour à Tous les campus et conserve ce repli', async () => {
    controller.start(root);
    choose('Avignon Université');
    choose(inha);
    choose('');
    expect(root.querySelectorAll('.abes-campus-toggle[aria-expanded="true"]').length).toBe(0);
    expect(visible().length).toBe(0);
    expect(options()).toEqual(['', 'Avignon Université', inha]);
    root.querySelector('.native-details')?.setAttribute('aria-expanded', 'true');
    await settle();
    expect(root.querySelectorAll('.abes-campus-toggle[aria-expanded="true"]').length).toBe(0);
    expect(visible().length).toBe(0);
  });
  it('Effacer replie également les campus précédemment sélectionnés', () => {
    controller.start(root); choose('Avignon Université'); choose(inha);
    root.querySelector<HTMLButtonElement>('.abes-campus-filter button')!.click();
    expect(root.querySelectorAll('.abes-campus-toggle').length).toBe(2);
    expect(root.querySelectorAll('.abes-campus-toggle[aria-expanded="true"]').length).toBe(0);
    expect(visible().length).toBe(0);
  });
  it('Effacer restitue toutes les localisations sans perdre le dépliage natif', () => {
    controller.start(root); choose(inha);
    const row = visible()[0];
    if (row) row.querySelector('button')?.setAttribute('aria-expanded', 'true');
    root.querySelector<HTMLButtonElement>('.abes-campus-filter button')?.click();
    expect(select()?.value).toBe('');
    expect(root.querySelectorAll('.abes-campus-filtered-out').length).toBe(0);
    expect(root.querySelectorAll('.abes-campus-toggle').length).toBe(2);
    expect(root.querySelector('nde-location:nth-of-type(2) button')?.getAttribute('aria-expanded')).toBe('true');
  });
  it('ajoute les localisations chargées ensuite aux choix même pendant un filtrage', async () => {
    controller.start(root); choose(inha);
    root.querySelector('cdk-accordion')!.insertAdjacentHTML('beforeend', rowHtml('Université de Lorraine : BU Lettres'));
    await settle();
    expect(options()).toEqual(['', 'Avignon Université', inha, 'Université de Lorraine']);
    expect(select()?.value).toBe(inha);
    expect(visible().length).toBe(2);
    choose('Université de Lorraine');
    expect(visible()[0]?.textContent).toContain('BU Lettres');
  });
  it('réinitialise le filtre quand la notice et son accordéon sont remplacés', async () => {
    controller.start(root); choose(inha);
    fixture(['Nîmes Université : BU Vauban']);
    await settle();
    expect(options()).toEqual(['', 'Nîmes Université']);
    expect(select()?.value).toBe('');
    expect(root.querySelectorAll('.abes-campus-filter').length).toBe(1);
  });
  it('garde le sélecteur et son focus stables pendant les réconciliations du DOM', async () => {
    controller.start(root);
    const el = select(); el?.focus(); choose(inha);
    root.querySelector('.native-details')?.setAttribute('aria-expanded', 'true');
    await settle();
    expect(select()).toBe(el);
    expect(document.activeElement).toBe(el!);
    expect(options()).toEqual(['', 'Avignon Université', inha]);
  });
  it('restaure exactement le DOM natif et ses contrôles à la destruction', () => {
    const original = root.innerHTML;
    controller.start(root); choose(inha);
    expect(root.querySelector('.getit-filter-button')?.classList.contains('abes-campus-native-filter-hidden')).toBeTrue();
    expect(root.querySelector('nde-expand-collapse button')?.classList.contains('abes-campus-native-filter-hidden')).toBeFalse();
    controller.destroy();
    expect(root.innerHTML).toBe(original);
  });
  it('permet de réduire un campus sélectionné même après une réconciliation', async () => {
    controller.start(root); choose(inha);
    root.querySelector<HTMLButtonElement>('.abes-campus-toggle')!.click();
    root.querySelector('.native-details')?.setAttribute('aria-expanded', 'true');
    await settle();
    expect(root.querySelector('.abes-campus-toggle')?.getAttribute('aria-expanded')).toBe('false');
    expect(visible().length).toBe(0);
  });
  it('conserve les lignes sans séparateur et respecte une ligne masquée nativement', () => {
    fixture(['Sans séparateur', ...names]);
    root.querySelectorAll<HTMLElement>('nde-location')[1].hidden = true;
    controller.start(root);
    expect(options()).toEqual(['', 'Sans séparateur', inha]);
    choose('Sans séparateur');
    expect(visible().length).toBe(1);
    expect(visible()[0]?.textContent).toContain('Sans séparateur');
  });
  it('permet aussi de retirer un ancien filtre natif qui avait exclu une bibliothèque', async () => {
    const rows = root.querySelectorAll<HTMLElement>('nde-location');
    rows[2].hidden = true;
    const nativeClear = root.querySelector<HTMLButtonElement>('nde-locations-filter button')!;
    nativeClear.classList.add('getit-clear-filters-button');
    nativeClear.addEventListener('click', () => { rows[2].hidden = false; });
    controller.start(root);
    const clear = root.querySelector<HTMLButtonElement>('.abes-campus-filter button');
    expect(clear?.disabled).toBeFalse();
    clear?.click();
    await settle();
    choose(inha);
    expect(visible().length).toBe(2);
  });
  it('décrit les correspondances du filtre sans annoncer visibles les enfants repliés', () => {
    controller.start(root); choose(inha);
    root.querySelector<HTMLButtonElement>('.abes-campus-toggle')!.click();
    expect(visible().length).toBe(0);
    expect(root.querySelector('[role=status]')?.textContent).toBe('2 localisations correspondant au filtre sur 3 chargées');
  });
  it('réinitialise la sélection au changement de docid même si le DOM et un campus sont réutilisés', async () => {
    const url = new URL(location.href); url.searchParams.set('docid', 'notice-un'); history.replaceState(null, '', url);
    controller.start(root); choose(inha);
    url.searchParams.set('docid', 'notice-deux'); history.replaceState(null, '', url);
    root.querySelector('.native-details')!.setAttribute('aria-expanded', 'false');
    await settle();
    expect(select()?.value).toBe('');
    expect(root.querySelectorAll('.abes-campus-filtered-out').length).toBe(0);
  });
});
