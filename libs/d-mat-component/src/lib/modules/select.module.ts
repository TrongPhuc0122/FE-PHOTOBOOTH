import { NgModule } from '@angular/core';
import { SelectSearchComponent } from '../components';
import { OptionDirective } from '../directives/option.directive';
import { SelectTriggerDirective } from '../directives/select-trigger.directive';
import { SelectDirective } from '../directives/select.directive';
import { SelectClearDirective } from '../directives/select-clear.directive';
import { SelectNotFoundDirective } from '../directives/select-not-found.directive';
import { SelectSearchInputComponent } from '../components/select-search-input/select-search-input.component';

@NgModule({
  imports: [
    SelectSearchComponent,
    SelectTriggerDirective,
    OptionDirective,
    SelectDirective,
    SelectClearDirective,
    SelectNotFoundDirective,
    SelectSearchInputComponent,
  ],
  exports: [
    SelectSearchComponent,
    SelectTriggerDirective,
    OptionDirective,
    SelectDirective,
    SelectClearDirective,
    SelectNotFoundDirective,
    SelectSearchInputComponent,
  ],
})
export class SelectModule {}
