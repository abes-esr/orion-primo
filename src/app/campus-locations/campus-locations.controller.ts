/**
 * Vue : 33CATESR_INST:TESTCAMPUSUI
 * Impact fonctionnel : regroupe les localisations contiguës sous des accordéons par établissement, conserve cotes/détails natifs et replie tout au retour sur « Tous les établissements ».
 * Fonctionnement technique : observe le DOM via MutationObserver (regroupé par requestAnimationFrame), restaure les nœuds avant chaque réconciliation et pilote les classes CSS sans déplacer les <nde-location> Angular.
 */
import { resolveLocationGroup } from './location-grouping';
import { LIBRARY_GROUP_MAPPING } from './library-group-mapping';
import { CampusGroupFilter } from './campus-filter';

interface SavedRow {
  title: HTMLElement;
  childLabel: HTMLElement;
  titleClass: string | null;
  attributes: Map<string, string | null>;
  labelButton: HTMLElement | null;
  label: string | null;
}

/** Couche additive : ne déplace jamais les composants Angular natifs. */
export class CampusLocationsController {
  private root?: HTMLElement;
  private observer?: MutationObserver;
  private frame = 0;
  private sequence = 0;
  private rows = new Map<HTMLElement, SavedRow>();
  private headings: HTMLElement[] = [];
  private states = new Map<Element, Map<string, boolean>>();
  private globalExpanded = false;
  private campusFilter = new CampusGroupFilter(() => {
    // Ouvrir à la sélection, puis respecter les replis manuels et Tout réduire.
    if (this.campusFilter.selected) this.states.forEach(states => states.set(this.campusFilter.selected, true));
    else {
      this.globalExpanded = false;
      this.states.forEach(states => states.forEach((_, group) => states.set(group, false)));
    }
    this.reconcile();
  });

  start(root: HTMLElement): void {
    this.destroy();
    this.root = root;
    this.observer = new MutationObserver(() => this.schedule());
    root.addEventListener('click', this.onNativeExpand, true);
    this.reconcile();
  }

  private observe(): void {
    if (this.root) this.observer?.observe(this.root, {
      subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['hidden', 'class', 'style', 'aria-expanded']
    });
  }

  private schedule(): void {
    if (!this.frame) this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.reconcile();
    });
  }

  private onNativeExpand = (event: Event): void => {
    const button = (event.target as Element)?.closest<HTMLElement>('nde-expand-collapse button');
    if (!button || !button.closest('nde-get-it, .locations-container, nde-locations-container')) return;
    this.globalExpanded = button.getAttribute('aria-expanded') !== 'true';
    this.states.forEach(states => states.forEach((_, key) => states.set(key, this.globalExpanded)));
    this.schedule();
  };

  private restore(): void {
    this.headings.forEach(heading => heading.remove());
    this.headings = [];
    for (const [row, saved] of this.rows) {
      // Ne jamais réécrire les nœuds texte détenus par Angular, ni les filtres natifs.
      saved.childLabel.remove();
      saved.title.classList.remove('abes-campus-original');
      if (!saved.title.className && saved.titleClass === null) saved.title.removeAttribute('class');
      row.classList.remove('abes-campus-child', 'abes-campus-collapsed');
      if (!row.className && saved.attributes.get('class') === null) row.removeAttribute('class');
      const originalId = saved.attributes.get('id');
      if (originalId === null) row.removeAttribute('id'); else if (originalId !== undefined) row.id = originalId;
      if (saved.labelButton) {
        if (saved.label === null) saved.labelButton.removeAttribute('aria-label');
        else saved.labelButton.setAttribute('aria-label', saved.label);
      }
    }
    this.rows.clear();
  }

  private reconcile(): void {
    if (!this.root) return;
    this.observer?.disconnect();
    const active = this.root.ownerDocument.activeElement as HTMLElement | null;
    const focusedGroup = active?.closest<HTMLElement>('.abes-campus-heading')?.dataset['group'];
    try {
      this.campusFilter.releaseRows();
      this.restore();
      const accordions = this.root.querySelectorAll<HTMLElement>('nde-locations-container cdk-accordion.locations-accordion');
      const availableRows = Array.from(accordions).flatMap(accordion =>
        Array.from(accordion.children).filter((el): el is HTMLElement =>
          el instanceof HTMLElement && el.tagName === 'NDE-LOCATION' && !el.hidden && getComputedStyle(el).display !== 'none'));
      this.campusFilter.update(this.root, availableRows);
      const liveParents = new Set<Element>(Array.from(accordions));
      this.states.forEach((_, parent) => { if (!liveParents.has(parent)) this.states.delete(parent); });
      for (const accordion of Array.from(accordions)) {
        const rows = Array.from(accordion.children).filter((el): el is HTMLElement => el.tagName === 'NDE-LOCATION');
        const groups = new Map<string, { row: HTMLElement; title: HTMLElement; child: string; index: number }[]>();
        rows.forEach((row, index) => {
          if (row.hidden || getComputedStyle(row).display === 'none') return;
          const title = row.querySelector<HTMLElement>('.getit-library-title');
          if (!title) return;
          // Le DOM inspecté n'expose pas libraryCode : aucun code n'est deviné.
          const parts = resolveLocationGroup(title.textContent || '', undefined, LIBRARY_GROUP_MAPPING);
          if (!parts) return;
          const entries = groups.get(parts.group) || [];
          entries.push({ row, title, child: parts.child, index });
          groups.set(parts.group, entries);
        });
        let states = this.states.get(accordion);
        if (!states) { states = new Map(); this.states.set(accordion, states); }
        for (const [group, entries] of groups) {
          if (entries.some((entry, i) => i > 0 && entry.index !== entries[i - 1].index + 1)) continue;
          const doc = this.root.ownerDocument;
          const heading = doc.createElement('h3');
          heading.className = 'abes-campus-heading';
          heading.dataset['group'] = group;
          const button = doc.createElement('button');
          button.type = 'button';
          button.className = 'abes-campus-toggle';
          const text = doc.createElement('span');
          text.textContent = group + ' (' + entries.length + ')';
          const arrow = doc.createElement('span');
          arrow.className = 'abes-campus-arrow';
          arrow.setAttribute('aria-hidden', 'true');
          arrow.textContent = '⌄';
          button.append(text, arrow);
          heading.append(button);
          const ids: string[] = [];
          entries.forEach(({ row, title, child }) => {
            const labelButton = title.closest<HTMLElement>('button');
            const childLabel = doc.createElement('span');
            childLabel.className = 'abes-campus-label mat-title-medium';
            childLabel.textContent = child;
            this.rows.set(row, { title, childLabel, titleClass: title.getAttribute('class'),
              attributes: new Map(['id', 'class'].map(name => [name, row.getAttribute(name)])),
              labelButton, label: labelButton?.getAttribute('aria-label') ?? null });
            // Identifiants propres au module pour aria-controls, sans toucher aux ids natifs existants.
            if (!row.id || ids.includes(row.id)) row.id = 'abes-campus-row-' + (++this.sequence);
            ids.push(row.id);
            row.classList.add('abes-campus-child');
            if (labelButton && !labelButton.hasAttribute('aria-label')) labelButton.setAttribute('aria-label', title.textContent?.trim() || child);
            title.classList.add('abes-campus-original');
            title.after(childLabel);
          });
          button.setAttribute('aria-controls', ids.join(' '));
          const apply = (expanded: boolean) => {
            states!.set(group, expanded);
            button.setAttribute('aria-expanded', String(expanded));
            for (const { row } of entries) {
              if (!expanded && row.contains(doc.activeElement)) button.focus();
              row.classList.toggle('abes-campus-collapsed', !expanded);
            }
          };
          button.addEventListener('click', () => {
            this.observer?.disconnect();
            apply(button.getAttribute('aria-expanded') !== 'true');
            this.observe();
          });
          accordion.insertBefore(heading, entries[0].row);
          this.headings.push(heading);
          apply(states.get(group) ?? this.globalExpanded);
          if (focusedGroup === group) button.focus();
        }
      }
    } catch (error) {
      this.campusFilter.destroy();
      this.restore();
      console.warn('ABES : regroupement désactivé, affichage natif conservé.', error);
    } finally { this.observe(); }
  }

  destroy(): void {
    this.observer?.disconnect();
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.root?.removeEventListener('click', this.onNativeExpand, true);
    this.campusFilter.destroy();
    this.restore();
    this.states.clear();
    this.globalExpanded = false;
    this.root = undefined;
  }
}
