import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { CommonModule } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DoCheck,
  ElementRef,
  HostBinding,
  inject,
  Input,
  input,
  OnDestroy,
  OnInit,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  AsyncValidatorFn,
  ControlValueAccessor,
  NgControl,
  Validators,
} from '@angular/forms';
import {
  MatAutocomplete,
  MatAutocompleteModule,
  MatAutocompleteOrigin,
  MatAutocompleteTrigger,
} from '@angular/material/autocomplete';
import {
  MatFormField,
  MatFormFieldControl,
} from '@angular/material/form-field';
import {
  debounceTime,
  delay,
  distinctUntilChanged,
  filter,
  map,
  Observable,
  of,
  ReplaySubject,
  scan,
  share,
  startWith,
  Subject,
  switchMap,
  takeUntil,
  takeWhile,
  tap,
} from 'rxjs';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatInputModule } from '@angular/material/input';
import { normalizeString } from '../../utils';
import { OptionDirective } from '../../directives';
import { DMatComponentIntl } from '../../models';
import { SELECT_INTL } from '../../tokens/d-mat-component-intl-tokens';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'd-select-search',
  imports: [
    MatAutocompleteModule,
    CommonModule,
    MatProgressBarModule,
    MatInputModule,
  ],
  template: `
    <input
      #input
      class="bg-transparent focus-within:outline-none w-full"
      type="text"
      [class]="classList()"
      [matAutocomplete]="auto"
      [matAutocompleteConnectedTo]="matAutocompleteOrigin"
      [placeholder]="placeholder"
      [readonly]="readonly()"
      [required]="required"
      [disabled]="disabled"
      (input)="querySubject.next(input.value)"
      (focusin)="onFocusIn($event)"
      (focusout)="onFocusOut($event)"
    />

    <mat-autocomplete
      #auto
      [class]="[panelClass(), '!pt-0'].join(' ')"
      [hideSingleSelectionIndicator]="true"
      requireSelection="true"
      [displayWith]="displayWith"
      (optionSelected)="emitValueOnSelected($event.option.value)"
    >
      @if (status() === 'loading' || status() === 'idle') {
      <mat-progress-bar
        class="!sticky top-0"
        mode="indeterminate"
      ></mat-progress-bar>
      }
      <mat-option [disabled]="true" class="!hidden"> </mat-option>
      @for (option of displayOptions(); track $index) {
      <mat-option [value]="option">
        @if(optionDirective()) {
        <ng-container
          *ngTemplateOutlet="
            optionDirective()?.templateRef || null;
            context: { $implicit: option }
          "
        ></ng-container>
        } @else {
        {{ this.filterKey() ? option[this.filterKey()!] : option }}
        }
      </mat-option>
      } @empty { @if (!this.isQueriedOptionsAvailable()) {
      <mat-option [disabled]="true">
        {{ selectIntl.noEntriesFoundLabel }}
      </mat-option>
      } }
    </mat-autocomplete>
  `,
  styles: [
    `
      span {
        opacity: 0;
        transition: opacity 200ms;
      }

      :host.floating span {
        opacity: 1;
      }
    `,
  ],
  providers: [
    { provide: MatFormFieldControl, useExisting: SelectSearchComponent },
    {
      provide: SELECT_INTL,
      useFactory: (intl: DMatComponentIntl) => intl.getIntl('select'),
      deps: [DMatComponentIntl],
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectSearchComponent<T>
  implements
    MatFormFieldControl<T | null>,
    ControlValueAccessor,
    OnInit,
    DoCheck,
    OnDestroy
{
  options = input.required<
    T[] | ((startsWith: string | null, page: number) => Observable<T[]>)
  >();
  filterKey = input<keyof T>();
  validatorKey = input<keyof T>();
  classList = input<string>('', { alias: 'inputClass' });
  panelClass = input<string>('', { alias: 'panelClass' });
  readonly = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  validateInitialValue = input<boolean, boolean | string>(true, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  optionDirective = contentChild(OptionDirective);

  valueChange = output<T | null>();
  selectionChange = output<T>();

  @Input()
  get value() {
    return this._value;
  }
  set value(newValue: T | null) {
    this._value$.next(newValue);
    this.writeValue(newValue);
  }
  private _value: T | null = null;

  stateChanges = new Subject<void>();

  static nextId = 0;
  @HostBinding() id = `d-select-search-${SelectSearchComponent.nextId++}`;

  @Input()
  get placeholder() {
    return this._placeholder;
  }
  set placeholder(plh: string) {
    this._placeholder = plh;
    this.stateChanges.next();
  }
  private _placeholder: string = '';

  ngControl = inject(NgControl, { optional: true });

  focused = false;

  touched = false;

  get empty(): boolean {
    return !this._inputElementRef().nativeElement.value;
  }

  @HostBinding('class.floating')
  get shouldLabelFloat() {
    return this.focused || !this.empty;
  }

  @Input('aria-describedby') userAriaDescribedBy = '';

  @Input({ transform: booleanAttribute })
  get required() {
    return (
      this._required ||
      !!this.ngControl?.control?.hasValidator(Validators.required)
    );
  }
  set required(req: boolean) {
    this._required = coerceBooleanProperty(req);
    this.required
      ? this.ngControl?.control?.addValidators(Validators.required)
      : this.ngControl?.control?.removeValidators(Validators.required);

    this.stateChanges.next();
  }
  private _required: boolean = false;

  @Input({ transform: booleanAttribute })
  get disabled() {
    return this._disabled;
  }
  set disabled(req: boolean) {
    this._disabled = req;
    this.setDisabledState(this._disabled);
  }
  private _disabled: boolean = false;

  get errorState(): boolean {
    if (this.touched || this.ngControl?.control?.touched) {
      const violateRequired = this.required && !this.value;
      const violateRequiredMatch = this._noEntriesMatch;

      return violateRequired || violateRequiredMatch;
    }

    return false;
  }

  controlType: string = 'd-select-search';

  protected readonly selectIntl = inject(SELECT_INTL);
  private readonly _matFormField = inject(MatFormField, {
    host: true,
    optional: true,
  });
  private readonly _inputElementRef =
    viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly _matAutocomplete = viewChild.required(MatAutocomplete);
  private readonly _matAutocompleteTrigger = viewChild.required(
    MatAutocompleteTrigger
  );
  private readonly _renderer = inject(Renderer2);
  private readonly _elementRef = inject(ElementRef);
  private readonly _thresholdPercent = 0.95;
  private readonly _nextPageSubject = new Subject<void>();
  private readonly _nextPage$ = this._nextPageSubject
    .asObservable()
    .pipe(takeUntilDestroyed(), debounceTime(200));
  protected readonly querySubject = new Subject<string>();
  private readonly _query$ = this.querySubject
    .asObservable()
    .pipe(takeUntilDestroyed(), debounceTime(200), distinctUntilChanged());
  private readonly _value$ = new ReplaySubject<T | null>(1);
  private readonly _destroy$ = new Subject<void>();

  private readonly _isServerSideOptions = computed(
    () => !Array.isArray(this.options())
  );

  protected readonly displayOptions = signal<T[]>([]);
  protected readonly status = signal<'idle' | 'loading' | 'loaded'>('idle');
  protected readonly isQueriedOptionsAvailable = signal<boolean>(true);
  private _noEntriesMatch = false;

  onChange: (obj: T | null) => void = () => {};
  onTouched: () => void = () => {};

  protected displayWith = (value: T | null | string): string => {
    if (value == null || value == undefined) return '';

    if (typeof value === 'string') return value;

    const key = this.filterKey();

    if (key && value.hasOwnProperty(key)) {
      return String((value as any)[key]);
    }

    return String(value);
  };

  protected get matAutocompleteOrigin() {
    return {
      elementRef: this._matFormField?._elementRef || this._inputElementRef(),
    } as MatAutocompleteOrigin;
  }

  protected get displayValue() {
    return this.displayWith(this.value);
  }

  private _requireMatchValidatorFunction?: AsyncValidatorFn;

  constructor() {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }
  }

  ngOnInit(): void {
    this.registerScrollListener();
    this.getOptionsOnOpen();
    this.patchValueWhenInput();

    if (!this._isServerSideOptions()) {
      this.displayOptions.set(this.options() as T[]);
      this.status.set('loaded');
    } else {
      //Register control validator if formControl detected
      if (this.ngControl) {
        this._requireMatchValidatorFunction = this.requireMatchValidator();
        this.ngControl.control?.addAsyncValidators(
          this._requireMatchValidatorFunction
        );

        this.validateInitialValue() &&
          this.ngControl?.control?.updateValueAndValidity();
      } else {
        this.registerValueValidator();
      }
    }
  }

  ngDoCheck() {
    if (this.touched) {
      return;
    }

    if (this.ngControl?.control?.touched) {
      this.touched = true;
      this.onTouched();
      this.stateChanges.next();
    }
  }

  setDescribedByIds(ids: string[]): void {
    this._elementRef.nativeElement.setAttribute(
      'aria-describedby',
      ids.join(' ')
    );
  }

  onContainerClick(event: MouseEvent): void {
    this._inputElementRef().nativeElement.focus();
    this.stateChanges.next();
  }

  onFocusIn(event: FocusEvent): void {
    if (!this.focused) {
      this.focused = true;
      this.stateChanges.next();
    }
  }

  onFocusOut(event: FocusEvent): void {
    if (
      !this._elementRef.nativeElement.contains(event.relatedTarget as Element)
    ) {
      this.touched = true;
      this.focused = false;
      this.onTouched();
      this.clearInputIfNotSelected();
      this.stateChanges.next();
    }
  }

  writeValue(value: T | null): void {
    this._value = value;
    this._inputElementRef().nativeElement.value = this.displayWith(value);
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._renderer.setProperty(
      this._elementRef.nativeElement,
      'disabled',
      isDisabled
    );

    this.stateChanges.next();
  }

  patchValueWhenInput(): void {
    this._query$.pipe(takeUntil(this._destroy$)).subscribe((query: string) => {
      const filterKey = this.filterKey();
      const isOptionSelected = !!this.value;
      const selectedText = isOptionSelected
        ? filterKey
          ? this.value![filterKey]
          : this.value
        : null;

      if (!isOptionSelected) return;
      else if (query !== selectedText) {
        this._value = null;
        this.onChange(null);
      }
    });
  }

  emitValueOnSelected(value: T): void {
    this._value = value;
    this.onChange(value);
    this.valueChange.emit(value);
    this.selectionChange.emit(value);
  }

  openPanel(delay: number = 100): void {
    setTimeout(() => this._matAutocompleteTrigger().openPanel(), delay);
  }

  //#region Private Methods
  private registerScrollListener(): void {
    let removeScrollListener = () => {};
    this._matAutocomplete()
      .opened.pipe(takeUntil(this._destroy$), delay(0)) // Wait for panel rendered
      .subscribe(() => {
        removeScrollListener();

        const panelEl = this._matAutocomplete()?.panel?.nativeElement;
        if (panelEl)
          removeScrollListener = this._renderer.listen(
            panelEl,
            'scroll',
            (event) => this.emitNextPageEvent(event)
          );
      });
  }

  private emitNextPageEvent(event: any): void {
    const threshold =
      (this._thresholdPercent * 100 * event.target.scrollHeight) / 100;
    const current = event.target.scrollTop + event.target.clientHeight;

    current > threshold && this._nextPageSubject.next();
  }

  private getOptionsOnOpen(): void {
    this._matAutocomplete()
      .opened.pipe(
        takeUntil(this._destroy$),
        switchMap(() =>
          this._query$.pipe(
            startWith(''),
            filter((q) => typeof q === 'string'),
            this._isServerSideOptions()
              ? this.getServerSideOptions()
              : this.getClientSideOptions()
          )
        )
      )
      .subscribe((options: T[]) => this.displayOptions.set(options));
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
            tap((_) => this.status.set('loading')),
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
                this.isQueriedOptionsAvailable.set(!!options.length);
              }
              currentPage++;
              this.status.set('loaded');
            }),
            takeWhile((options: T[]) => options.length > 0, true),
            scan(
              (options: T[], newOptions: T[]) => options.concat(newOptions),
              []
            ),
            share()
          );
        })
      );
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

          return matchQueryOptions;
        })
      );
  }

  private requireMatchValidator(): AsyncValidatorFn {
    return (
      control: AbstractControl
    ): Observable<{ [key: string]: any } | null> => {
      const value = control.value;

      if (!value) return of(null);

      const key = this.validatorKey();
      const hasMatchInDisplayOptions = this.displayOptions().some((o) =>
        key ? o[key] === value[key] : o == value
      );

      if (hasMatchInDisplayOptions) {
        this._noEntriesMatch = !hasMatchInDisplayOptions;
        return of(null);
      }

      return of(value).pipe(
        this.getServerSideMatchOption(),
        map((validOption) => (validOption ? null : { requiredMatch: true })),
        tap((result) => (this._noEntriesMatch = !!result))
      );
    };
  }

  private getServerSideMatchOption(): (
    option$: Observable<T>
  ) => Observable<T | null> {
    return (option$: Observable<T>) =>
      option$.pipe(
        switchMap((option: T) => {
          const query = this.filterKey()
            ? option[this.filterKey()!] || ''
            : (option as any);

          return (
            this.options() as (
              startsWith: string | null,
              page: number
            ) => Observable<T[]>
          )(query, 0).pipe(
            map(
              (result) =>
                result.find((o) =>
                  this.validatorKey()
                    ? o[this.validatorKey()!] == option[this.validatorKey()!]
                    : o == option
                ) || null
            )
          );
        })
      );
  }

  private clearInputIfNotSelected(): void {
    if (!this.value) {
      this._inputElementRef().nativeElement.value = '';
    }
  }

  private registerValueValidator(): void {
    const valueSet$ = this._value$.pipe(
      filter(Boolean),
      distinctUntilChanged()
    );

    valueSet$
      .pipe(
        filter((value) => {
          const key = this.validatorKey();
          const hasMatchInDisplayOptions = this.displayOptions().some((o) =>
            key ? o[key] === value[key] : o == value
          );

          if (hasMatchInDisplayOptions) {
            this._noEntriesMatch = !hasMatchInDisplayOptions;
            return false;
          }

          return true;
        }),
        this.getServerSideMatchOption()
      )
      .subscribe((result) => {
        this._noEntriesMatch = !result;
        this.stateChanges.next();
      });
  }
  //#endregion

  ngOnDestroy(): void {
    if (this.ngControl?.control && this._requireMatchValidatorFunction) {
      this.ngControl.control.removeAsyncValidators(
        this._requireMatchValidatorFunction
      );
    }

    this._destroy$.next();
    this._destroy$.complete();
  }
}
