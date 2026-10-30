import { computed, Injectable, Signal, signal } from '@angular/core';
import { ParamValue } from '../models';
import { HttpParams } from '@angular/common/http';

/**
 * A reactive service for managing query parameters used in data fetching logic.
 *
 * This service is designed to be extended or injected where request parameters
 * need to be set, updated, or cleared in a reactive and declarative way.
 *
 * @template K A union of string literal types representing valid query param keys.
 * These keys will be used to type-safely access and manipulate parameter values
 * throughout the service.
 */
@Injectable({
  providedIn: 'root',
})
export abstract class QueryParamService<K extends string> {
  /**
   * Internal signal storing current query parameters.
   */
  private _params = signal<Partial<Record<K, ParamValue>>>({});

  /** Internal signal storing metadata or object references for each param key */
  private readonly _paramRefs = signal<Partial<Record<K, unknown>>>({});

  /**
   * Reactive computed value for accessing current parameters.
   */
  readonly params = computed(() => this._params());

  /** Reactive computed signal exposing reference metadata per param key */
  readonly paramRefs = computed(() => this._paramRefs());

  /**
   * An abstract computed signal that should return an `HttpParams` instance
   * based on the current `params` state.
   *
   * Implementing classes must define how these reactive parameters are mapped
   * and transformed into valid `HttpParams` for use in HTTP requests.
   *
   * This allows for custom formatting (e.g. serializing arrays, ignoring nulls,
   * trimming strings) and centralizes HTTP query parameter logic in one place.
   *
   * **Example implementation:**
   *
   * ```ts
   * protected get httpParams() {
   *   return computed(() => {
   *     const raw = this.params();
   *
   *     const normalizedParams = Object.fromEntries(
   *       Object.entries(raw)
   *         .filter(
   *           ([_, value]) => !(typeof value === 'string' && value.trim() === '')
   *         )
   *         .map(([key, value]) => {
   *           if (Array.isArray(value)) return [key, value.map(String)];
   *           return [key, String(value)];
   *         })
   *     ) as Record<string, string | string[]>;
   *
   *     return new HttpParams({ fromObject: normalizedParams });
   *   });
   * }
   * ```
   *
   * This example:
   * - Removes empty string values from the parameters
   * - Converts all values to strings (or array of strings)
   * - Uses `HttpParams.fromObject()` to build the query
   */
  protected abstract get httpParams(): Signal<HttpParams>;

  /**
   * Retrieves the reference object associated with a param key.
   * @param key The parameter name.
   */
  getParamRef<T = unknown>(key: K): T | undefined {
    return this._paramRefs()[key] as T | undefined;
  }

  /**
   * Sets a parameter value, optionally with a reference object.
   * @param key The parameter name.
   * @param value The value to set.
   * @param ref Optional reference object associated with the value.
   */
  setParam(key: K, value: ParamValue, ref?: unknown): void {
    this._params.update((prev) => ({ ...prev, [key]: value }));
    if (ref !== undefined) {
      this._paramRefs.update((prev) => ({ ...prev, [key]: ref }));
    }
  }

  /**
   * Sets multiple parameters with optional reference objects.
   * Accepts either a plain value or an object with value/ref.
   * @param entries A record of key → value or { value, ref }
   */
  setParams(entries: Partial<Record<K, ParamValue>>): void;
  setParams(
    entries: Partial<Record<K, { value: ParamValue; ref?: unknown }>>
  ): void;
  setParams(
    entries: Partial<
      Record<K, ParamValue | { value: ParamValue; ref?: unknown }>
    >
  ): void {
    const [values, refs] = this.getValuesAndRefsFromEntries(entries);

    this._params.set(values);
    this._paramRefs.set(refs);
  }

  /**
   * Patches multiple parameters with optional reference objects.
   * Accepts either a plain value or an object with value/ref.
   * @param entries A record of key → value or { value, ref }
   */
  patchParams(entries: Partial<Record<K, ParamValue>>): void;
  patchParams(
    entries: Partial<Record<K, { value: ParamValue; ref?: unknown }>>
  ): void;
  patchParams(
    entries: Partial<
      Record<K, ParamValue | { value: ParamValue; ref?: unknown }>
    >
  ): void {
    const [values, refs] = this.getValuesAndRefsFromEntries(entries);

    this._params.update((prev) => ({ ...prev, ...values }));
    if (Object.keys(refs).length > 0) {
      this._paramRefs.update((prev) => ({ ...prev, ...refs }));
    }
  }

  /**
   * Clears specific parameters or all parameters if no keys are provided.
   * Also clears corresponding references.
   * @param keys Keys to remove, or all if omitted.
   */
  clearParams(keys?: K[] | K): void {
    const keyArray = [keys].flat().filter(Boolean) as K[];

    this._params.update((prev) => {
      if (!keys) return {} as Record<K, ParamValue>;

      const next = { ...prev };
      for (const key of keyArray) delete next[key];
      return next;
    });

    this._paramRefs.update((prev) => {
      if (!keys) return {} as Record<K, ParamValue>;
      const next = { ...prev };
      for (const key of keyArray) delete next[key];
      return next;
    });
  }

  private getValuesAndRefsFromEntries(
    entries: Partial<
      Record<K, ParamValue | { value: ParamValue; ref?: unknown }>
    >
  ): [Record<K, ParamValue>, Record<K, unknown>] {
    const values = {} as Record<K, ParamValue>;
    const refs = {} as Record<K, unknown>;

    for (const [key, entry] of Object.entries<
      ParamValue | { value: ParamValue; ref?: unknown }
    >(
      entries as Record<
        string,
        ParamValue | { value: ParamValue; ref?: unknown }
      >
    )) {
      const _key = key as K;

      if (typeof entry === 'object' && entry !== null && 'value' in entry) {
        values[_key] = entry.value;
        if (entry.ref !== undefined) refs[_key] = entry.ref;
      } else {
        values[_key] = entry!;
      }
    }

    return [values, refs];
  }
}
