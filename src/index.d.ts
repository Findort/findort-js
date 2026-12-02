export type PlaceType =
  | 'address' | 'street' | 'poi' | 'locality' | 'city'
  | 'district' | 'county' | 'state' | 'country';

export interface Address {
  street?: string;
  housenumber?: string;
  postcode?: string;
  locality?: string;
  district?: string;
  city?: string;
  county?: string;
  state?: string;
  country?: string;
  /** ISO 3166-1 alpha-2, upper case, e.g. "CH" */
  countryCode?: string;
}

export interface Place {
  /** OSM type letter + id, e.g. "W254958900" */
  id: string;
  /** Ready-to-show one-line label */
  label: string;
  name: string;
  type: PlaceType;
  /** OSM key:value, e.g. "amenity:restaurant" */
  category: string;
  address: Address;
  location: { lat: number; lon: number };
  /** [minLon, minLat, maxLon, maxLat] */
  bbox?: [number, number, number, number];
}

export interface FindortOptions {
  /** pk_… in the browser, sk_… on servers */
  key?: string;
  /** Default https://api.findort.ch */
  baseUrl?: string;
  /** Default language for results: de, fr, it, en */
  lang?: string;
  /** Default country filter: "ch" or ["ch", "li"] */
  country?: string | string[];
  /** Request timeout in ms, default 8000 */
  timeout?: number;
  fetch?: typeof fetch;
}

export interface SearchOptions {
  limit?: number;
  lang?: string;
  country?: string | string[];
  near?: { lat: number; lon: number } | [number, number] | string;
  /** [minLon, minLat, maxLon, maxLat] */
  bbox?: [number, number, number, number] | string;
  types?: PlaceType[] | string;
  signal?: AbortSignal;
}

export interface ReverseOptions {
  limit?: number;
  lang?: string;
  /** Search radius in km */
  radius?: number;
  types?: PlaceType[] | string;
  signal?: AbortSignal;
}

export declare const VERSION: string;
export declare const DEFAULT_BASE_URL: string;

export declare class FindortError extends Error {
  status: number;
  /** 'timeout' and 'network_error' (status 0) come from the client itself. */
  code: 'invalid_request' | 'missing_key' | 'invalid_key' | 'origin_not_allowed' | 'rate_limited' | 'quota_exceeded' | 'secret_key_in_url' | 'upstream_error' | 'timeout' | 'network_error' | string;
}

export declare class Findort {
  constructor(key?: string, options?: FindortOptions);
  constructor(options?: FindortOptions);
  search(q: string, options?: SearchOptions): Promise<Place[]>;
  reverse(lat: number, lon: number, options?: ReverseOptions): Promise<Place[]>;
  geocode(q: string, options?: Omit<SearchOptions, 'limit'>): Promise<Place | null>;
}

export interface AutocompleteOptions {
  /** Typing pause in ms before a request is sent. Default 200. */
  wait?: number;
  /** Queries shorter than this (trimmed) resolve to [] without a request. Default 3. */
  minLength?: number;
}

/** Debounced search where only the latest call resolves with results. A number is `wait`. */
export declare function autocomplete(client: Findort, options?: number | AutocompleteOptions): (q: string, options?: SearchOptions) => Promise<Place[]>;

export default Findort;
