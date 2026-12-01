import { CampusLocationsController } from './campus-locations.controller';

describe('Regroupement DOM non intrusif', () => {
  let root: HTMLElement;
  let controller: CampusLocationsController;
  const fixture = (names: string[]) => {
    root.innerHTML = '<nde-locations-container><cdk-accordion class="locations-accordion">' +
      names.map(name => '<nde-location><div class="accordion-header"><button class="title" aria-expanded="false"><span class="getit-library-title">' +
        name + '</span></button><button class="native-chevron" aria-expanded="false">Détails</button></div><div class="details" hidden>Détails natifs</div></nde-location>').join('') +
      '</cdk-accordion></nde-locations-container>';
    root.querySelectorAll<HTMLElement>('nde-location').forEach(row => {
      row.querySelector('.native-chevron')!.addEventListener('click', () => {
        const details = row.querySelector<HTMLElement>('.details')!;
        details.hidden = !details.hidden;
      });
    });
  };
  beforeEach(() => {
    root = document.createElement('section');
    document.body.append(root);
    controller = new CampusLocationsController();
  });
  afterEach(() => { controller.destroy(); root.remove(); });
  const toggle = () => root.querySelector<HTMLButtonElement>('.abes-campus-toggle')!;

  it('groupe même une seule bibliothèque et conserve les lignes à leur place', () => {
    fixture(['Bordeaux : INSPE']);
    const row = root.querySelector('nde-location')!;
    const parent = row.parentNode;
    controller.start(root);
    expect(toggle().textContent).toContain('Bordeaux');
    expect(row.parentNode).toBe(parent);
    expect(root.querySelector('.abes-campus-label')!.textContent).toBe('INSPE');
    expect(getComputedStyle(row).display).toBe('none');
    toggle().click();
    expect(getComputedStyle(row).display).not.toBe('none');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    (row.querySelector('.native-chevron') as HTMLButtonElement).click();
    expect(row.querySelector<HTMLElement>('.details')!.hidden).toBeFalse();
  });
  it('restaure exactement les titres et attributs à la destruction', () => {
    fixture(['Bordeaux : INSPE', 'Bordeaux : BU']);
    const original = root.innerHTML;
    controller.start(root);
    controller.destroy();
    expect(root.innerHTML).toBe(original);
  });
  it('laisse les groupes non contigus et les titres non séparables inchangés', () => {
    fixture(['Bordeaux : A', 'Sans séparateur', 'Bordeaux : B']);
    controller.start(root);
    expect(root.querySelectorAll('.abes-campus-toggle').length).toBe(0);
    expect(root.querySelectorAll('nde-location[hidden]').length).toBe(0);
  });
  it('ignore les localisations déjà masquées par le filtre natif', () => {
    fixture(['Bordeaux : A', 'Bordeaux : B']);
    const rows = root.querySelectorAll<HTMLElement>('nde-location');
    rows[1].hidden = true;
    controller.start(root);
    toggle().click();
    expect(rows[0].hidden).toBeFalse();
    expect(rows[1].hidden).toBeTrue();
    expect(rows[1].querySelector('.getit-library-title')!.textContent).toBe('Bordeaux : B');
  });
  it('réconcilie les nouvelles lignes sans doublons et préserve le choix ouvert', async () => {
    fixture(['Bordeaux : A']);
    controller.start(root);
    toggle().click();
    const row = root.querySelector('nde-location')!.cloneNode(true) as HTMLElement;
    row.hidden = false;
    row.querySelector('.getit-library-title')!.textContent = 'Bordeaux : B';
    root.querySelector('cdk-accordion')!.append(row);
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(root.querySelectorAll('.abes-campus-toggle').length).toBe(1);
    expect(root.querySelectorAll('nde-location[hidden]').length).toBe(0);
    expect(toggle().getAttribute('aria-controls')!.split(' ').length).toBe(2);
  });
  it('ramène le focus sur le groupe quand un enfant focalisé est replié', () => {
    fixture(['Bordeaux : A']);
    controller.start(root);
    toggle().click();
    root.querySelector<HTMLButtonElement>('.native-chevron')!.focus();
    toggle().click();
    expect(document.activeElement).toBe(toggle());
  });
  it('reconstruit proprement après un changement de notice', async () => {
    fixture(['Bordeaux : A']);
    controller.start(root);
    fixture(['Nîmes : Vauban']);
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(root.querySelectorAll('.abes-campus-toggle').length).toBe(1);
    expect(toggle().textContent).toContain('Nîmes');
    expect(root.textContent).not.toContain('Bordeaux');
  });
  it('respecte un filtre natif appliqué après activation du module', async () => {
    fixture(['Bordeaux : A', 'Bordeaux : B']);
    controller.start(root);
    toggle().click();
    const row = root.querySelectorAll<HTMLElement>('nde-location')[1];
    row.hidden = true;
    row.classList.add('native-filtered');
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(row.hidden).toBeTrue();
    expect(row.classList.contains('native-filtered')).toBeTrue();
    expect(toggle().getAttribute('aria-controls')!.split(' ').length).toBe(1);
  });
  it('préserve le nœud texte Angular et tient compte de ses mises à jour', async () => {
    fixture(['Bordeaux : A']);
    const title = root.querySelector('.getit-library-title')!;
    const originalNode = title.firstChild!;
    controller.start(root);
    expect(title.firstChild).toBe(originalNode);
    originalNode.textContent = 'Nîmes : Vauban';
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(toggle().textContent).toContain('Nîmes');
    controller.destroy();
    expect(title.textContent).toBe('Nîmes : Vauban');
    expect(title.firstChild).toBe(originalNode);
  });
  it('synchronise Tout afficher et Tout réduire depuis la barre sœur nde-get-it', async () => {
    fixture(['Bordeaux : A', 'Nîmes : B']);
    const getIt = document.createElement('nde-get-it');
    getIt.append(root.firstElementChild!);
    const toolbar = document.createElement('nde-expand-collapse');
    const native = document.createElement('button');
    native.setAttribute('aria-expanded', 'false');
    native.addEventListener('click', () => native.setAttribute('aria-expanded', String(native.getAttribute('aria-expanded') !== 'true')));
    toolbar.append(native);
    getIt.prepend(toolbar);
    root.append(getIt);
    controller.start(root);
    native.click();
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(root.querySelectorAll('.abes-campus-toggle[aria-expanded="true"]').length).toBe(2);
    expect(root.querySelectorAll('.abes-campus-collapsed').length).toBe(0);
    native.click();
    await new Promise(resolve => setTimeout(resolve, 80));
    expect(root.querySelectorAll('.abes-campus-toggle[aria-expanded="false"]').length).toBe(2);
  });
});
