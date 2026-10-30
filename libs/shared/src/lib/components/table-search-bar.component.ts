import { BreakpointObserver } from '@angular/cdk/layout';
import {
  Component,
  contentChild,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBar } from '@angular/material/progress-bar';
import {
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  Observable,
  scan,
  share,
  startWith,
  Subject,
  switchMap,
  takeWhile,
  tap,
} from 'rxjs';
import { IOption } from '../models/option';
import { OptionDirective, ScrollDirective } from '@next/d-mat-component';
import { NgTemplateOutlet } from '@angular/common';

@Component({
  selector: 'table-search-bar',
  imports: [
    MatIconModule,
    MatAutocompleteModule,
    MatProgressBar,
    NgTemplateOutlet,
    ScrollDirective
  ],
  template: `
    <mat-icon
      class="absolute top-1/2 left-2 -translate-y-1/2 text-[var(--mat-sys-on-surface-variant)]"
    >
      search
    </mat-icon>

    <input
      #matAutocompleteOrigin="matAutocompleteOrigin"
      #inputEl
      matAutocompleteOrigin
      class="w-full h-10 ps-8 bg-transparent pe-3 transition-all rounded-3xl border-2 border-[var(--mat-sys-primary)] focus-within:outline-none focus:ring focus:ring-[var(--mat-sys-primary)]/50"
      [placeholder]="placeholder()"
      (keyup)="queryChanged.emit(inputEl.value)"
      (keydown.enter)="search.emit(inputEl.value)"
      (input)="querySubject.next(inputEl.value)"
      [matAutocomplete]="panel"
      [matAutocompleteConnectedTo]="
        smallBreakpoint() ? this : matAutocompleteOrigin
      "
    />

    <mat-autocomplete
      #panel="matAutocomplete"
      [class]="'!rounded-2xl'"
      (onScroll)="nextPageSubject.next()"
      [hideSingleSelectionIndicator]="true"
      (optionSelected)="search.emit($event.option.value)"
    >
      @if (options()) {
      <!--prettier-ignore-->
      @let optionTemplate = contentOption();
      @for (option of displayedOptions(); track option.text) {
      <mat-option [value]="option.text" class="!text-sm">
        @if (optionTemplate) {
        <ng-template
          *ngTemplateOutlet="
            optionTemplate.templateRef;
            context: { $implicit: option }
          "
        ></ng-template>
        } @else {
        {{ option.text }}}
      </mat-option>
      } @if (status() === 'loading') {
      <mat-option [disabled]="true"></mat-option>
      <mat-progress-bar mode="indeterminate"></mat-progress-bar>
      } }
    </mat-autocomplete>
  `,
  styles: [
    `
      :host {
        @apply relative flex-1 basis-36;
      }
    `,
  ],
})
export class TableSearchBarComponent {
  placeholder = input<string>($localize`:@@shared.placeholder.search:Tìm kiếm`);
  options =
    input<(startsWith: string | null, page: number) => Observable<IOption[]>>();

  queryChanged = output<string>();
  search = output<string>();

  contentOption = contentChild(OptionDirective);

  smallBreakpoint = toSignal(
    inject(BreakpointObserver)
      .observe('(min-width: 640px)')
      .pipe(map((e) => e.matches))
  );

  elementRef = inject(ElementRef);

  status = signal<'idle' | 'loading' | 'loaded'>('idle');

  displayedOptions = signal<IOption[]>([]);

  protected readonly querySubject = new Subject<string>();
  private readonly _query$ = this.querySubject.asObservable().pipe(
    filter(() => !!this.options()),
    takeUntilDestroyed(),
    debounceTime(200),
    distinctUntilChanged()
  );

  protected readonly nextPageSubject = new Subject<void>();
  private readonly _nextPage$ = this.nextPageSubject.asObservable().pipe(
    filter((_) => !!this.options()),
    takeUntilDestroyed(),
    debounceTime(200)
  );

  constructor() {
    this.getSuggestionsByQuery();
  }

  //#region Private methods
  private getSuggestionsByQuery(): void {
    this._query$
      .pipe(
        filter((q) => typeof q === 'string'),
        this.getSearchOptionsResult()
      )

      .subscribe((options) => this.displayedOptions.set(options));
  }

  private getSearchOptionsResult(): (
    query$: Observable<string>
  ) => Observable<IOption[]> {
    return (query$: Observable<string>) =>
      query$.pipe(
        switchMap((query: string) => {
          let currentPage = 0;

          return this._nextPage$.pipe(
            startWith(0),
            map((_) => currentPage),
            distinctUntilChanged(),
            tap((_) => this.status.set('loading')),
            switchMap((_) =>
              (
                this.options() as (
                  startsWith: string | null,
                  page: number
                ) => Observable<IOption[]>
              )(query, currentPage)
            ),
            tap((_) => {
              currentPage++;
              this.status.set('loaded');
            }),
            takeWhile((options) => options.length > 0, true),
            scan(
              (options: IOption[], newOptions: IOption[]) =>
                options.concat(newOptions),
              []
            ),
            share()
          );
        })
      );
  }
  //#endregion
}
