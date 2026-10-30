import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatOption } from '@angular/material/autocomplete';
import { SelectDirective } from '../../directives/select.directive';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import {
  MatCheckboxChange,
  MatCheckboxModule,
} from '@angular/material/checkbox';
import { MatSelect } from '@angular/material/select';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { SelectClearDirective } from '../../directives/select-clear.directive';
import { SelectNotFoundDirective } from '../../directives/select-not-found.directive';
import { map } from 'rxjs';
import { MatDivider } from '@angular/material/divider';

@Component({
  selector: 'd-select-search-input',
  imports: [
    ReactiveFormsModule,
    MatProgressSpinnerModule,
    MatCheckboxModule,
    MatDivider,
  ],
  template: `
    <div
      class="flex items-center px-4 min-h-12 has-[mat-checkbox]:!pl-[0.3rem]"
    >
      @if (enableToggleAllCheckbox() && !isServerSideOptionSource()) {
      <mat-checkbox
        class="*:first:*:!opacity-100 mr-1"
        [disableRipple]="true"
        [checked]="toggleAllCheckboxChecked()"
        (change)="handleToggleAllChange($event)"
      ></mat-checkbox>
      }

      <input
        #dSelectSearchInput
        [class]="classList()"
        class="bg-transparent focus-within:outline-none flex-1 min-w-0"
        [placeholder]="placeholder()"
        (input)="queryChange.emit(dSelectSearchInput.value)"
        (keydown)="stopDefaultKeyboardInteraction($event)"
      />

      <div class="shrink-0 translate-x-1">
        @let clearTriggerMode = clearTriggerVisibleOn(); @if (status() ===
        'loading') {
        <mat-spinner [diameter]="20"></mat-spinner>
        } @else if (((clearTriggerMode === 'filter' && dSelectSearchInput.value)
        || (clearTriggerMode === 'option-selected' && isOptionsSelected() ||
        clearTriggerMode === 'both')) ) {
        <ng-content select="[dSelectClear]"></ng-content>
        }
      </div>
    </div>

    <mat-divider></mat-divider>

    @if (status() === 'loaded' && !isQueriedOptionsAvailable()) {
    <ng-content select="[dSelectNotFound]"></ng-content>
    }
  `,
  styles: [
    `
      :host {
        @apply block box-content cursor-text w-full;

        --mdc-checkbox-selected-hover-state-layer-opacity: 0;
        --mdc-checkbox-unselected-hover-state-layer-opacity: 0;
        --mdc-checkbox-selected-focus-state-layer-opacity: 0;
        --mdc-checkbox-unselected-focus-state-layer-opacity: 0;
        --mdc-checkbox-selected-pressed-state-layer-opacity: 0;
        --mdc-checkbox-unselected-pressed-state-layer-opacity: 0;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectSearchInputComponent {
  classList = input<string>('', { alias: 'inputClass' });
  placeholder = input<string>('');
  enableToggleAllCheckbox = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) =>
      coerceBooleanProperty(v) && this._matSelect.multiple,
  });
  toggleAllCheckboxChecked = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  clearTriggerVisibleOn = input<'option-selected' | 'filter' | 'both'>(
    'filter'
  );

  queryChange = output<string>();
  toggledAll = output<boolean>();
  clear = output<void>();

  private readonly _renderer = inject(Renderer2);
  private readonly _matSelect = inject(MatSelect, { host: true });
  private readonly _matOption = inject(MatOption, {
    host: true,
  });
  private readonly _inputRef =
    viewChild.required<ElementRef<HTMLInputElement>>('dSelectSearchInput');
  private readonly _selectDirective = inject(SelectDirective, { host: true });
  protected readonly selectClearDirective = contentChild(SelectClearDirective);
  protected readonly selectNotFoundDirective = contentChild(
    SelectNotFoundDirective
  );

  protected readonly status = signal<'idle' | 'loading' | 'loaded'>('idle');
  private _isToggleAllCheckboxChecked = false;
  protected readonly isQueriedOptionsAvailable = this._selectDirective.isQueriedOptionsAvailable;

  protected readonly isOptionsSelected = toSignal(
    this._matSelect.valueChange.pipe(
      map((event) => [event].flat().filter(Boolean)),
      map((options) => !!options.length)
    )
  );

  protected readonly isServerSideOptionSource = computed(
    () => !Array.isArray(this._selectDirective.options())
  );

  constructor() {
    this.handleLoadingEvent();
    this.handleOpenEvent();
  }

  ngOnInit(): void {
    if (
      (!this._matSelect.multiple || this.isServerSideOptionSource()) &&
      this.enableToggleAllCheckbox()
    ) {
      throw new Error(
        'SelectSearchInputComponent.enableToggleAllCheckbox only available on mat-select multiple and client-side options'
      );
    }
  }

  ngAfterViewInit(): void {
    this.overrideOptionBehavior();
  }

  ngAfterContentInit(): void {
    if (this.selectClearDirective()) {
      this._renderer.addClass(
        this.selectClearDirective()!.elementRef.nativeElement,
        'cursor-pointer'
      );
      this._renderer.listen(
        this.selectClearDirective()!.elementRef.nativeElement,
        'click',
        () => {
          this.clearInput();
        }
      );
    }
  }

  @HostListener('click', ['$event'])
  handleClickEvent(): void {
    this.focusInput();
  }

  stopDefaultKeyboardInteraction(event: KeyboardEvent): void {
    if (
      event.code === 'Space' ||
      (event.ctrlKey && event.key.toLowerCase() === 'a')
    )
      event.stopPropagation();
  }

  handleToggleAllChange(event: MatCheckboxChange): void {
    this.toggledAll.emit(event.checked);

    this._isToggleAllCheckboxChecked = event.checked;

    this.setAllOptionsCheckedState(this._isToggleAllCheckboxChecked);
  }

  //#region Private method
  private clearInput(): void {
    const input = this._inputRef().nativeElement;
    input.value = '';

    input.dispatchEvent(new Event('input', { bubbles: true }));
    this.clear.emit();
  }

  private focusInput(): void {
    setTimeout(() => this._inputRef().nativeElement.focus());
  }

  private overrideOptionBehavior(): void {
    this._matOption.disabled = true;

    const optionElement = this._matOption._getHostElement();

    this._renderer.addClass(optionElement, 'd-select-search-input');
  }

  private handleLoadingEvent(): void {
    this._selectDirective.loading.subscribe((status) => {
      this.status.set(status ? 'loading' : 'loaded');
    });
  }

  private handleOpenEvent(): void {
    this._matSelect._openedStream
      .pipe(takeUntilDestroyed())
      .subscribe((_) => this.focusInput());
  }

  private setAllOptionsCheckedState(checked: boolean): void {
    if (!this._matSelect?.options) return;

    this._matSelect.options
      .filter((o) => o.value)
      .filter((o) => o.selected !== checked)
      .forEach((o) => (checked ? o.select() : o.deselect()));
  }
  //#endregion
}
