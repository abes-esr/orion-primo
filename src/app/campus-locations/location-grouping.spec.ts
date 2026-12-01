import { splitLocationTitle, resolveLocationGroup } from './location-grouping';

describe('Découpage des localisations', () => {
  it('sépare Bordeaux et sa bibliothèque sans perdre le reste du titre', () => {
    expect(splitLocationTitle("Université de Bordeaux : INSPE de Bordeaux(Mérignac). Siège"))
      .toEqual({ group: 'Université de Bordeaux', child: 'INSPE de Bordeaux(Mérignac). Siège' });
  });
  it('conserve les deux-points internes et retire uniquement les espaces périphériques', () => {
    expect(splitLocationTitle('  Polynésie : Nouméa : BU  '))
      .toEqual({ group: 'Polynésie', child: 'Nouméa : BU' });
  });
  it('ne regroupe pas un titre ambigu ou incomplet', () => {
    for (const title of ['Bibliothèque', ': BU', 'Université : ', '']) {
      expect(splitLocationTitle(title)).toBeNull();
    }
  });
  it('privilégie uniquement une correspondance de code explicitement fournie', () => {
    const mapping = { '123': { group: 'Université validée', child: 'BU validée' } };
    expect(resolveLocationGroup('Ancien nom : BU', '123', mapping))
      .toEqual({ group: 'Université validée', child: 'BU validée' });
    expect(resolveLocationGroup('Ancien nom : BU', undefined, mapping))
      .toEqual({ group: 'Ancien nom', child: 'BU' });
  });
  it('ne fusionne pas les variantes de nom par rapprochement approximatif', () => {
    expect(splitLocationTitle('Université Bordeaux : BU')?.group)
      .not.toBe(splitLocationTitle('Université de Bordeaux : BU')?.group);
  });
});
