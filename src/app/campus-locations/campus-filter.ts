/**
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : remplace le filtre natif par un sélecteur par établissement conservant toutes les options disponibles, avec bouton « Effacer » et bilan accessible (FR/EN).
 * Fonctionnement technique : masque réversiblement le filtre natif (.abes-campus-native-filter-hidden), filtre les <nde-location> chargés via .abes-campus-filtered-out et réinitialise la sélection au changement de notice (docid).
 */
import { resolveLocationGroup } from './location-grouping';
import { LIBRARY_GROUP_MAPPING } from './library-group-mapping';

let nextFilterId = 0;

/** Filtre des lignes chargées, sans lancer le filtre natif par bibliothèque. */
export class CampusGroupFilter {
  selected = '';
  private accordion?: Element;
  private recordId?: string | null;
  private element?: HTMLElement;
  private select?: HTMLSelectElement;
  private clear?: HTMLButtonElement;
  private status?: HTMLElement;
  private nativeClear?: HTMLButtonElement;
  private signature = '';
  private filtered = new Map<HTMLElement, string | null>();
  private nativeControls = new Map<HTMLElement, string | null>();

  constructor(private onChange: () => void) {}

  releaseRows(): void {
    this.filtered.forEach((original, row) => {
      row.classList.remove('abes-campus-filtered-out');
      if (original === null && !row.className) row.removeAttribute('class');
    });
    this.filtered.clear();
  }

  update(root: HTMLElement, rows: HTMLElement[]): void {
    const accordion = root.querySelector('cdk-accordion.locations-accordion');
    const recordId = new URLSearchParams(location.search).get('docid');
    if (accordion !== this.accordion || recordId !== this.recordId) {
      this.selected = '';
      this.accordion = accordion ?? undefined;
      this.recordId = recordId;
    }
    const entries = rows.map(row => {
      const title = row.querySelector('.getit-library-title')?.textContent?.trim() || '';
      return { row, group: resolveLocationGroup(title, undefined, LIBRARY_GROUP_MAPPING)?.group || title };
    }).filter(entry => entry.group);
    const groups = Array.from(new Set(entries.map(entry => entry.group)));
    if (!groups.length) { this.destroy(); return; }
    if (!groups.includes(this.selected)) this.selected = '';

    const doc = root.ownerDocument;
    const en = (new URLSearchParams(location.search).get('lang') || doc.documentElement.lang).startsWith('en');
    const label = en ? 'Filter by institution' : 'Filtrer par établissement';
    const all = en ? 'All institutions' : 'Tous les établissements';
    const clearText = en ? 'Clear' : 'Effacer';
    if (!this.element?.isConnected || !root.contains(this.element)) {
      this.element?.remove();
      this.signature = '';
      const element = doc.createElement('div');
      element.className = 'abes-campus-filter';
      const caption = doc.createElement('label');
      const select = doc.createElement('select');
      select.id = 'abes-campus-filter-' + (++nextFilterId);
      caption.htmlFor = select.id;
      caption.textContent = label;
      select.addEventListener('change', () => {
        this.selected = select.value;
        this.onChange();
      });
      const clear = doc.createElement('button');
      clear.type = 'button';
      clear.textContent = clearText;
      clear.addEventListener('click', () => {
        this.selected = '';
        select.value = '';
        // Une sélection native antérieure a pu retirer des lignes du DOM.
        // La laisser effaçable même lorsque notre sélecteur remplace son UI.
        if (this.nativeClear && root.contains(this.nativeClear)) this.nativeClear.click();
        this.onChange();
        select.focus();
      });
      const status = doc.createElement('span');
      status.className = 'abes-campus-filter-status';
      status.setAttribute('role', 'status');
      element.append(caption, select, clear, status);
      const bar = root.querySelector('.getit-locations-filter-bar');
      if (bar) bar.prepend(element);
      else accordion?.parentElement?.insertBefore(element, accordion);
      this.element = element;
      this.select = select;
      this.clear = clear;
      this.status = status;
    }
    const signature = JSON.stringify([all, ...groups]);
    if (signature !== this.signature) {
      this.select!.replaceChildren();
      for (const group of ['', ...groups]) {
        const option = doc.createElement('option');
        option.value = group;
        option.textContent = group || all;
        this.select!.append(option);
      }
      this.signature = signature;
    }
    this.select!.value = this.selected;
    this.nativeClear = root.querySelector<HTMLButtonElement>('nde-locations-filter .getit-clear-filters-button') ?? undefined;
    this.clear!.disabled = !this.selected && !this.nativeClear;

    // Ne masquer que le contrôle de filtre, jamais Tout afficher ni la pagination.
    root.querySelectorAll<HTMLElement>('.getit-filter-button, nde-locations-filter').forEach(control => {
      if (!this.nativeControls.has(control)) this.nativeControls.set(control, control.getAttribute('class'));
      control.classList.add('abes-campus-native-filter-hidden');
    });
    let count = 0;
    for (const entry of entries) {
      if (!this.selected || entry.group === this.selected) count++;
      else {
        this.filtered.set(entry.row, entry.row.getAttribute('class'));
        entry.row.classList.add('abes-campus-filtered-out');
      }
    }
    const summary = en
      ? `${count} locations matching the filter out of ${entries.length} loaded`
      : `${count} localisations correspondant au filtre sur ${entries.length} chargées`;
    if (this.status!.textContent !== summary) this.status!.textContent = summary;
  }

  destroy(): void {
    this.releaseRows();
    this.nativeControls.forEach((original, control) => {
      control.classList.remove('abes-campus-native-filter-hidden');
      if (original === null && !control.className) control.removeAttribute('class');
    });
    this.nativeControls.clear();
    this.element?.remove();
    this.element = undefined;
    this.select = undefined;
    this.clear = undefined;
    this.status = undefined;
    this.nativeClear = undefined;
    this.signature = '';
    this.selected = '';
    this.accordion = undefined;
    this.recordId = undefined;
  }
}
