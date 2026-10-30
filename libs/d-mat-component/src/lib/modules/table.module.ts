import { NgModule } from '@angular/core';
import {
  TableAltHeaderDirective,
  TableHeaderDirective,
  TableHeaderDefDirective,
  TableColumnDirective,
  TableSearchDirective,
  TableExpandableRowDirective,
  TableButtonGroupDirective,
  TableGapDirective,
  TableNoDataRowDirective,
  TableColumnDefDirective,
  TableAltHeaderDefDirective,
} from '../directives';
import { TableComponent } from '../components';

@NgModule({
  imports: [
    TableComponent,
    TableAltHeaderDirective,
    TableAltHeaderDefDirective,
    TableHeaderDirective,
    TableHeaderDefDirective,
    TableColumnDirective,
    TableColumnDefDirective,
    TableSearchDirective,
    TableExpandableRowDirective,
    TableButtonGroupDirective,
    TableGapDirective,
    TableNoDataRowDirective,
  ],
  exports: [
    TableComponent,
    TableAltHeaderDirective,
    TableAltHeaderDefDirective,
    TableHeaderDirective,
    TableHeaderDefDirective,
    TableColumnDirective,
    TableColumnDefDirective,
    TableSearchDirective,
    TableExpandableRowDirective,
    TableButtonGroupDirective,
    TableGapDirective,
    TableNoDataRowDirective,
  ],
})
export class TableModule {}
