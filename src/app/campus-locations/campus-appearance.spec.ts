describe('Présentation du regroupement', () => {
  let root: HTMLElement;
  let style: HTMLStyleElement;
  beforeAll(async () => {
    const response = await fetch('/assets/css/custom.css');
    if (!response.ok) throw new Error('CSS asset indisponible : ' + response.status);
    style = document.createElement('style');
    // Reproduire le modèle de boîte mesuré dans le shell Primo distant.
    style.textContent = 'nde-locations-container button { box-sizing: content-box; }\n' + await response.text();
    document.head.append(style);
  });
  afterAll(() => style.remove());
  beforeEach(() => {
    root = document.createElement('nde-locations-container');
    root.style.cssText = 'display:block;width:320px';
    root.innerHTML = '<h3 class="abes-campus-heading"><button class="abes-campus-toggle" aria-expanded="false"><span>Université avec un intitulé très long et plusieurs bibliothèques</span><span class="abes-campus-arrow">⌄</span></button></h3>';
    document.body.append(root);
  });
  afterEach(() => root.remove());
  it('garde le bouton et le chevron dans la largeur disponible', () => {
    const button = root.querySelector('button')!;
    const rect = button.getBoundingClientRect();
    expect(rect.right).toBeLessThanOrEqual(root.getBoundingClientRect().right + 1);
    expect(getComputedStyle(button).boxSizing).toBe('border-box');
  });
  it('retire le fond sans retirer la bordure', () => {
    const s = getComputedStyle(root.querySelector('button')!);
    expect(s.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(parseFloat(s.borderRightWidth)).toBeGreaterThan(0);
  });
  it('agrandit seulement le chevron et centre sa boîte verticalement', () => {
    const arrow = root.querySelector<HTMLElement>('.abes-campus-arrow')!;
    const button = root.querySelector('button')!;
    expect(getComputedStyle(arrow).fontSize).toBe('20px');
    expect(getComputedStyle(button.querySelector('span')!).fontSize).toBe('15px');
    for (const expanded of ['false', 'true']) {
      button.setAttribute('aria-expanded', expanded);
      const a = arrow.getBoundingClientRect(), b = button.getBoundingClientRect();
      expect(Math.abs((a.top+a.bottom-b.top-b.bottom)/2)).toBeLessThanOrEqual(1);
    }
  });
});
