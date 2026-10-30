import {
  computed,
  contentChild,
  Directive,
  inject,
  Input,
  input,
  output,
  Renderer2,
  signal,
} from '@angular/core';
import { MatSelect } from '@angular/material/select';
import {
  debounceTime,
  delay,
  distinctUntilChanged,
  EMPTY,
  filter,
  from,
  map,
  merge,
  mergeMap,
  Observable,
  of,
  ReplaySubject,
  scan,
  share,
  startWith,
  Subject,
  switchMap,
  takeWhile,
  tap,
  toArray,
} from 'rxjs';
import { AbstractControl, AsyncValidatorFn, NgControl } from '@angular/forms';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { SelectSearchInputComponent } from '../components/select-search-input/select-search-input.component';
import { normalizeString } from '../utils';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Directive({
  selector: 'mat-select[d-select]',
  exportAs: 'dSelect',
})
export class SelectDirective<T = any> {
  options = input.required<
    T[] | ((startsWith: string | null, page: number) => Observable<T[]>)
  >();
  filterKey = input<keyof T>();
  validatorKey = input<keyof T>();
  hideInvalidSelectedOption = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  validateInitialValue = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  optionsUpdated = output<T[]>();
  loading = output<boolean>();

  @Input()
  set value(newValue: T | T[] | null) {
    this._value$.next(newValue);
  }

  private readonly _matSelect = inject(MatSelect, {
    self: true,
  });
  private readonly _ngControl = inject(NgControl, {
    self: true,
    optional: true,
  });
  private readonly _selectSearch = contentChild(SelectSearchInputComponent);
  private readonly _renderer = inject(Renderer2);
  private readonly _thresholdPercent = 0.95;
  private readonly _nextPageSubject = new Subject<void>();
  private readonly _nextPage$ = this._nextPageSubject
    .asObservable()
    .pipe(debounceTime(200));
  private readonly _querySubject = new Subject<string>();
  private readonly _query$ = this._querySubject
    .asObservable()
    .pipe(debounceTime(200), distinctUntilChanged());
  private readonly _value$ = new ReplaySubject<T | T[] | null>(1);

  private readonly _isServerSideOptions = computed(
    () => !Array.isArray(this.options())
  );

  private readonly _isQueriedOptionsAvailable = signal<boolean>(true);
  readonly isQueriedOptionsAvailable = computed(() =>
    this._isQueriedOptionsAvailable()
  );

  constructor() {
    this.handlePanelOnOpen();

    const originCompareWithFnc = this._matSelect.compareWith;

    // Loop respectively a (MatOption.value) and compare to b which is this._matSelect.value
    this._matSelect.compareWith = (a: any, b: any): boolean =>
      originCompareWithFnc(a, b) ||
      ('value' in a && 'value' in b && a.value === b.value);
  }

  ngOnInit(): void {
    if (!this._isServerSideOptions())
      this.optionsUpdated.emit(this.options() as T[]);
    else {
      this.registerValueValidator();

      //Register control validator if formControl detected
      if (this._ngControl) {
        (this._ngControl as any)?.form.addAsyncValidators(
          this.requireMatchValidator()
        );
        this.validateInitialValue() &&
          (this._ngControl as any)?.form.updateValueAndValidity();
      }
    }
  }

  ngAfterViewInit(): void {
    this.handleFilterEvent();
  }

  ngAfterContentInit() {
    if (!this._selectSearch()) {
      throw new Error(
        'SelectSearchInputComponent is required as content child!'
      );
    }
  }

  openPanel(delay: number = 100): void {
    setTimeout(() => this._matSelect.open(), delay);
  }

  //#region Private region
  private handlePanelOnOpen(): void {
    this.registerScrollListener();
    this.getOptionsOnOpen();
  }

  private getServerSideOptions(): (
    query$: Observable<string>
  ) => Observable<T[]> {
    return (query$: Observable<string>) =>
      query$.pipe(
        switchMap((query: string) => {
          let currentPage = 0;

          return this._nextPage$.pipe(
            startWith(0),
            map((_) => currentPage),
            distinctUntilChanged(),
            tap((_) => this.loading.emit(true)),
            switchMap((page) =>
              (
                this.options() as (
                  startsWith: string | null,
                  page: number
                ) => Observable<T[]>
              )(query, page)
            ),
            tap((options: T[]) => {
              if (currentPage === 0) {
                this._isQueriedOptionsAvailable.set(!!options.length);
              }
              currentPage++;
              this.loading.emit(false);
            }),
            takeWhile((options: T[]) => options.length > 0, true),
            scan(
              (options: T[], newOptions: T[]) => options.concat(newOptions),
              []
            ),
            map((options: T[]) => this.appendSelectedOptionsToEnd(options)),
            share()
          );
        })
      ) as Observable<T[]>;
  }

  private getClientSideOptions(): (
    query$: Observable<string>
  ) => Observable<T[]> {
    return (query$: Observable<string>) =>
      query$.pipe(
        map((query) => query.toLowerCase()),
        map((query) => {
          const normalizedQuery = normalizeString(query);
          const matchQueryOptions = (this.options() as T[]).filter((o) => {
            const value = String(
              this.filterKey() ? o[this.filterKey()!] || '' : o
            );
            return normalizeString(value).includes(normalizedQuery);
          });

          return this.appendSelectedOptionsToEnd(matchQueryOptions);
        })
      );
  }

  private registerScrollListener(): void {
    let removeScrollListener = () => {};
    this._matSelect._openedStream
      .pipe(takeUntilDestroyed(), delay(0)) // Wait for panel rendered
      .subscribe(() => {
        removeScrollListener();

        removeScrollListener = this._renderer.listen(
          this._matSelect.panel.nativeElement,
          'scroll',
          (event) => this.emitNextPageEvent(event)
        );
      });
  }

  private getOptionsOnOpen(): void {
    this._matSelect._openedStream
      .pipe(
        takeUntilDestroyed(),
        switchMap(() =>
          this._query$.pipe(
            startWith(''),
            filter((q) => typeof q === 'string'),
            distinctUntilChanged(),
            this._isServerSideOptions()
              ? this.getServerSideOptions()
              : this.getClientSideOptions()
          )
        )
      )
      .subscribe((options: T[]) => this.optionsUpdated.emit(options));
  }

  private appendSelectedOptionsToEnd(
    optionSource: T[],
    selectedOptions?: T[]
  ): T[] {
    const selectedOption =
      selectedOptions ||
      [this._matSelect.selected || []].flat().map((o) => o.value);

    const notInSourceSelectedOptions = selectedOption
      .filter((o) => (this.validatorKey() ? o?.[this.validatorKey()] : !!o))
      .filter(
        (so) =>
          !optionSource.some((o) =>
            this.filterKey()
              ? so[this.filterKey()] === o[this.filterKey()!]
              : so == o
          )
      );

    return optionSource.concat(notInSourceSelectedOptions);
  }

  private emitNextPageEvent(event: any): void {
    const threshold =
      (this._thresholdPercent * 100 * event.target.scrollHeight) / 100;
    const current = event.target.scrollTop + event.target.clientHeight;

    current > threshold && this._nextPageSubject.next();
  }

  private handleFilterEvent(): void {
    this._selectSearch()?.queryChange.subscribe((query) =>
      this._querySubject.next(query)
    );
  }

  private registerValueValidator(): void {
    const valueSet$ = merge(
      this._value$,
      (this._ngControl as any)?.form.valueChanges.pipe(
        startWith((this._ngControl as any)?.form.value)
      ) || EMPTY
    ).pipe(map((value) => [value].flat().filter(Boolean) as T[]));

    if (this.hideInvalidSelectedOption()) {
      valueSet$
        .pipe(
          map((arrayOfValue) => {
            const key = this.filterKey();
            const selectedOptions = [this._matSelect.selected]
              .flat()
              .map((o) => o.value);

            return arrayOfValue.filter(
              (value) =>
                !selectedOptions.some((so) =>
                  key ? so?.[key] === value?.[key] : so === value
                )
            );
          }),
          filter((arrayOfValue) => !!arrayOfValue.length),
          this.getValidOptions()
        )
        .subscribe((validOptions) => this.optionsUpdated.emit(validOptions));
    } else {
      valueSet$
        .pipe(
          map((arrayOfValue) =>
            this.appendSelectedOptionsToEnd(
              //Filter Boolean to ignore the SelectSearchComponent option
              this._matSelect.options?.map((o) => o.value).filter(Boolean) ||
                [],
              arrayOfValue
            )
          ),
          tap((options) => this.optionsUpdated.emit(options))
        )
        .subscribe();
    }
  }

  private requireMatchValidator(): AsyncValidatorFn {
    return (
      control: AbstractControl
    ): Observable<{ [key: string]: any } | null> => {
      const arrayOfValue = [control.value].flat().filter(Boolean);

      if (!arrayOfValue.length) return of(null);

      const matSelectedOptions = this._matSelect._selectionModel.selected.map(
        (o) => o.value
      );
      const key = this.validatorKey();
      const areAllSelectedByInteraction = arrayOfValue.every((value) =>
        matSelectedOptions.some((o) =>
          key ? o[key] === value[key] : o == value
        )
      );

      if (areAllSelectedByInteraction) return of(null);

      return of(arrayOfValue).pipe(
        this.getValidOptions(),
        map((validOptions) =>
          validOptions.length === arrayOfValue.length
            ? null
            : { requiredMatch: true }
        )
      );
    };
  }

  private getValidOptions(): (
    arrayOfOption$: Observable<T[]>
  ) => Observable<T[]> {
    return (arrayOfOption$: Observable<T[]>) =>
      arrayOfOption$.pipe(
        mergeMap((arrayOfValue: T[]) =>
          from(arrayOfValue).pipe(
            mergeMap((value: T) => {
              const query = this.filterKey()
                ? value[this.filterKey()!] || ''
                : (value as any);
              return (
                this.options() as (
                  startsWith: string | null,
                  page: number
                ) => Observable<T[]>
              )(query, 0).pipe(
                map((result) =>
                  result.find((o) =>
                    this.validatorKey()
                      ? o[this.validatorKey()!] == value[this.validatorKey()!]
                      : o == value
                  )
                )
              );
            }),
            toArray(),
            map((validOptions) => validOptions.filter(Boolean) as T[])
          )
        )
      );
  }
  //#endregion
}
