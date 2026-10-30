import { NgModule } from '@angular/core';
import { Modal, ModalDialog } from '../components';
import { ModalActionsDirective, ModalContentDirective, ModalTitleDirective } from '../directives';

@NgModule({
  imports: [Modal, ModalDialog, ModalActionsDirective, ModalContentDirective, ModalTitleDirective],
  exports: [Modal, ModalDialog, ModalActionsDirective, ModalContentDirective, ModalTitleDirective],
})
export class ModalModule {}
