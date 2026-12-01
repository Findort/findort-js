import type { Place } from './index';
export { Findort } from './index';

export declare class FindortSearch extends HTMLElement {
  /** The place the user picked, or null after typing. */
  selected: Place | null;
  value: string;
  clear(): void;
}

declare global {
  interface HTMLElementTagNameMap {
    'findort-search': FindortSearch;
  }
  interface HTMLElementEventMap {
    'findort-select': CustomEvent<{ place: Place }>;
    'findort-error': CustomEvent<{ error: Error }>;
  }
}
