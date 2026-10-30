import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  inject,
  Input,
  input,
  Optional,
  output,
  Self,
  signal,
  viewChild,
} from '@angular/core';
import {
  ControlValueAccessor,
  FormGroupDirective,
  FormsModule,
  NG_VALIDATORS,
  NgControl,
  NgForm,
} from '@angular/forms';
import { CountryCode, Examples } from '../../utils/country-code';
import { MatFormFieldControl } from '@angular/material/form-field';
import { phoneNumberValidator } from '../../utils/validators';
import { MatMenu, MatMenuModule } from '@angular/material/menu';
import { ErrorStateMatcher, MatRippleModule } from '@angular/material/core';
import { Subject } from 'rxjs';
import { coerceArray, coerceBooleanProperty } from '@angular/cdk/coercion';
import parsePhoneNumberFromString, {
  E164Number,
  getExampleNumber,
  CountryCode as CC,
  NationalNumber,
  PhoneNumber,
  AsYouType,
} from 'libphonenumber-js';
import { FocusMonitor } from '@angular/cdk/a11y';
import { MatDividerModule } from '@angular/material/divider';
import { PhoneNumberSearchPipe } from '../../pipes/search-pipe';

export type PhoneNumberFormat = 'default' | 'national' | 'international';

export interface ICountry {
  name: string;
  iso2: string;
  dialCode: string;
  priority: number;
  areaCodes?: string[];
  flagClass: string;
  placeHolder?: string;
}

/**
 * Built on top of `ngx-mat-input-tel`
 * A comprehensive international phone number input component built on Angular Material's MatFormFieldControl
 * and implementing ControlValueAccessor for reactive forms compatibility.
 *
 * Key Features:
 * - Allows user to input and format phone numbers according to international standards.
 * - Supports country selection from a dropdown list with flags and dial codes.
 * - Configurable list of allowed countries (`onlyCountries`) and preferred countries shown on top (`preferredCountries`).
 * - Supports different phone number formats: 'default', 'national', 'international'.
 * - Provides live validation and error state matching.
 * - Integrates Angular Material focus monitoring and accessibility features.
 * - Offers optional search input in country selector with configurable placeholder.
 * - Emits events on country change, keyboard interaction, and blur.
 * - Supports disabling, required state, placeholders, and custom CSS class via Angular signals.
 *
 * Inputs:
 * - `autocomplete`: string ('off' | 'tel') - autocomplete attribute for input element.
 * - `cssClass`: string - custom CSS class applied to the input.
 * - `maxLength`: number - max length of the input.
 * - `name`: string - name attribute of the input.
 * - `onlyCountries`: string[] - ISO2 country codes to restrict the dropdown.
 * - `preferredCountries`: string[] - ISO2 country codes to appear at the top.
 * - `searchPlaceholder`: string - placeholder text for the search box.
 * - `enablePlaceholder`: boolean|string - whether to show placeholder text.
 * - `enableSearch`: boolean|string - whether to enable the search box.
 * - `resetOnChange`: boolean|string - whether to reset input on country change.
 * - `format`: 'default' | 'national' | 'international' - phone number display format.
 * - `required`: boolean - required state for validation.
 * - `disabled`: boolean - disabled state.
 * - `placeholder`: string - input placeholder.
 * - `aria-describedby`: string - ARIA description ids.
 *
 * Outputs:
 * - `countryChanged`: emits selected country info on country change.
 * - `onKeyDown`: emits keyboard events from input.
 * - `onBlur`: emits blur events.
 *
 * Usage example:
 * ```html
 * <d-phone-input
 *   [onlyCountries]="['us', 'ca']"
 *   [preferredCountries]="['us']"
 *   [format]="'international'"
 *   [required]="true"
 *   (countryChanged)="onCountryChange($event)"
 *   formControlName="phoneNumber"
 * ></d-phone-input>
 * ```
 */
@Component({
  selector: 'd-phone-input',
  imports: [
    MatRippleModule,
    MatMenuModule,
    FormsModule,
    MatDividerModule,
    PhoneNumberSearchPipe,
  ],
  template: `
    <div class="d-phone-input-container">
      <button
        type="button"
        matRipple
        [matMenuTriggerFor]="menu"
        class="country-selector arrow-drop-down"
        [disabled]="disabled"
        (menuOpened)="menuSearchInput()?.nativeElement?.focus()"
      >
        <span
          class="country-selector-flag flag flags-sprite"
          [class]="selectedCountry()?.flagClass || ''"
        ></span>
        @if (selectedCountry()?.dialCode) {
        <span class="country-selector-code"
          >+{{ selectedCountry()?.dialCode || '' }}</span
        >
        }
      </button>

      <mat-menu
        #menu="matMenu"
        class="d-phone-input-overlay-pane"
        [backdropClass]="'d-phone-input-overlay-backdrop'"
      >
        @if (enableSearch()) {
        <input
          #menuSearchInput
          class="country-search"
          [(ngModel)]="searchCriteria"
          type="text"
          [placeholder]="searchPlaceholder()"
          (click)="$event.stopPropagation()"
          style="
          width: calc(100% - 4px);
          height: 34px;
          border-top: none;
          border-right: none;
          border-left: none;
          border-image: initial;
          border-bottom: 1px solid rgb(221, 221, 221);
          font-size: 14px;
          padding: 20px 10px 24px;
          box-sizing: border-box;
          background: transparent;
          margin: 2px;
        "
        />
        } @for (country of preferredCountriesInDropDown(); track $index) {
        <button
          type="button"
          mat-menu-item
          class="country-list-button"
          (click)="onCountrySelect(country, focusable)"
        >
          <div class="icon-wrapper">
            <div class="flag flags-sprite" [class]="country.flagClass"></div>
          </div>
          <div class="label-wrapper">
            {{ country.name }}
            @if (country?.dialCode) {
            <span [style]="!searchCriteria ? 'white-space: nowrap' : ''"
              >+{{ country.dialCode }}
              @if (country.areaCodes) {
              <ng-container>
                {{ country.areaCodes.join(', ') }}
              </ng-container>
              }
            </span>
            }
          </div>
        </button>
        } @if (preferredCountriesInDropDown().length) {
        <mat-divider></mat-divider>
        } @for (country of allCountries() | search: searchCriteria; track
        $index) {
        <button
          type="button"
          mat-menu-item
          class="country-list-button"
          (click)="onCountrySelect(country, focusable)"
        >
          <div class="icon-wrapper">
            <div class="flag flags-sprite" [class]="country.flagClass"></div>
          </div>
          <div class="label-wrapper">
            {{ country.name }}
            @if (country?.dialCode) {<span
              [style]="!searchCriteria ? 'white-space: nowrap' : ''"
              >+{{ country.dialCode }}
              @if (country.areaCodes) {
              <ng-container>
                {{ country.areaCodes.join(', ') }}
              </ng-container>
              }
            </span>
            }
          </div>
        </button>
        }
      </mat-menu>

      <input
        class="d-phone-input"
        matInput
        type="tel"
        inputmode="tel"
        [autocomplete]="autocomplete()"
        [class]="cssClass()"
        (blur)="onTouched()"
        (keypress)="onInputKeyPress($event)"
        (keydown)="onInputKeyDown($event)"
        [(ngModel)]="phoneNumber"
        (ngModelChange)="onPhoneNumberChange()"
        [placeholder]="placeholder || selectedCountry()?.placeHolder || ''"
        [disabled]="disabled"
        #focusable
        [maxlength]="maxLength()"
      />
    </div>
  `,
  styles: [
    `
      :host {
        @media print {
          --ngxMatInputTel-flag-display: none;
        }

        &.floating {
          .country-selector,
          input.d-phone-input::placeholder {
            opacity: 1;
          }
        }

        .d-phone-input-container {
          display: flex;
          height: var(--ngxMatInputTel-height, 24px);
        }

        input {
          border: none;
          background: none;
          outline: none;
          font: inherit;
          color: var(--mat-sys-on-surface);
          width: 100%;
          box-sizing: border-box;
          padding-right: 6px;
          padding-left: 4px;
          position: relative;
          z-index: 0;

          &.d-phone-input {
            &::placeholder {
              opacity: var(
                --ngxMatInputTel-placeholder-opacity,
                var(--ngxMatInputTel-opacity, 0)
              );
            }
          }
        }
        .icon-wrapper {
          padding-right: 24px;
        }

        .flag.flags-sprite {
          background-position: 100% 0;
          background-size: 100% auto;
          filter: drop-shadow(1px 1px 1px rgba(0, 0, 0, 0.54));
          height: 14px;
          width: 24px;
        }

        .mdc-button__label {
          margin-right: auto;
        }

        .dialCode-text {
          white-space: nowrap;
        }

        .country-selector {
          display: flex;
          align-items: center;
          border-radius: 0;
          flex-shrink: 0;
          height: initial;
          line-height: unset;
          padding: 1px;
          opacity: var(
            --ngxMatInputTel-selector-opacity,
            var(--ngxMatInputTel-opacity, 0)
          );
          transition: opacity 200ms;
          border: unset;
          background-color: transparent;
          font: inherit inherit;

          &.arrow-drop-down {
            background-position: right center;
            background-repeat: no-repeat;
            background-size: 18px auto;
          }

          &:disabled {
            color: rgba(#000, 0.38);
          }
        }

        .country-selector-code {
          color: var(--mdc-outlined-text-field-input-text-color);
          padding-right: 18px;
        }

        .country-selector-flag {
          display: var(--ngxMatInputTel-flag-display, inline-block);
          margin-right: 0.5ex;
        }

        .country-list-button {
          color: rgba(#000, 0.87);
          direction: ltr;
          font-size: 16px;
          font-weight: 400;
          height: initial;
          line-height: normal;
          min-height: 48px;
          padding: 14px 24px;
          text-align: left;
          text-transform: none;
          width: 100%;
        }

        /* Country flag classes */
        .flag.KY {
          background-position: 0 0;
        }
        .flag.AC {
          background-position: 0 -14px;
        }
        .flag.AE {
          background-position: 0 -28px;
        }
        .flag.AF {
          background-position: 0 -42px;
        }
        .flag.AG {
          background-position: 0 -56px;
        }
        .flag.AI {
          background-position: 0 -70px;
        }
        .flag.AL {
          background-position: 0 -84px;
        }
        .flag.AM {
          background-position: 0 -98px;
        }
        .flag.AO {
          background-position: 0 -112px;
        }
        .flag.AQ {
          background-position: 0 -126px;
        }
        .flag.AR {
          background-position: 0 -140px;
        }
        .flag.AS {
          background-position: 0 -154px;
        }
        .flag.AT {
          background-position: 0 -168px;
        }
        .flag.AU {
          background-position: 0 -182px;
        }
        .flag.AW {
          background-position: 0 -196px;
        }
        .flag.AX {
          background-position: 0 -210px;
        }
        .flag.AZ {
          background-position: 0 -224px;
        }
        .flag.BA {
          background-position: 0 -238px;
        }
        .flag.BB {
          background-position: 0 -252px;
        }
        .flag.BD {
          background-position: 0 -266px;
        }
        .flag.BE {
          background-position: 0 -280px;
        }
        .flag.BF {
          background-position: 0 -294px;
        }
        .flag.BG {
          background-position: 0 -308px;
        }
        .flag.BH {
          background-position: 0 -322px;
        }
        .flag.BI {
          background-position: 0 -336px;
        }
        .flag.BJ {
          background-position: 0 -350px;
        }
        .flag.BL {
          background-position: 0 -364px;
        }
        .flag.BM {
          background-position: 0 -378px;
        }
        .flag.BN {
          background-position: 0 -392px;
        }
        .flag.BO {
          background-position: 0 -406px;
        }
        .flag.BQ {
          background-position: 0 -420px;
        }
        .flag.BR {
          background-position: 0 -434px;
        }
        .flag.BS {
          background-position: 0 -448px;
        }
        .flag.BT {
          background-position: 0 -462px;
        }
        .flag.BV {
          background-position: 0 -476px;
        }
        .flag.BW {
          background-position: 0 -490px;
        }
        .flag.BY {
          background-position: 0 -504px;
        }
        .flag.BZ {
          background-position: 0 -518px;
        }
        .flag.CA {
          background-position: 0 -532px;
        }
        .flag.CC {
          background-position: 0 -546px;
        }
        .flag.CD {
          background-position: 0 -560px;
        }
        .flag.CF {
          background-position: 0 -574px;
        }
        .flag.CG {
          background-position: 0 -588px;
        }
        .flag.CH {
          background-position: 0 -602px;
        }
        .flag.CI {
          background-position: 0 -616px;
        }
        .flag.CK {
          background-position: 0 -630px;
        }
        .flag.CL {
          background-position: 0 -644px;
        }
        .flag.CM {
          background-position: 0 -658px;
        }
        .flag.CN {
          background-position: 0 -672px;
        }
        .flag.CO {
          background-position: 0 -686px;
        }
        .flag.CP {
          background-position: 0 -700px;
        }
        .flag.CR {
          background-position: 0 -714px;
        }
        .flag.CU {
          background-position: 0 -728px;
        }
        .flag.CV {
          background-position: 0 -742px;
        }
        .flag.CW {
          background-position: 0 -756px;
        }
        .flag.CX {
          background-position: 0 -770px;
        }
        .flag.CY {
          background-position: 0 -784px;
        }
        .flag.CZ {
          background-position: 0 -798px;
        }
        .flag.DE {
          background-position: 0 -812px;
        }
        .flag.DG {
          background-position: 0 -826px;
        }
        .flag.DJ {
          background-position: 0 -840px;
        }
        .flag.DK {
          background-position: 0 -854px;
        }
        .flag.DM {
          background-position: 0 -868px;
        }
        .flag.DO {
          background-position: 0 -882px;
        }
        .flag.DZ {
          background-position: 0 -896px;
        }
        .flag.EA {
          background-position: 0 -910px;
        }
        .flag.EC {
          background-position: 0 -924px;
        }
        .flag.EE {
          background-position: 0 -938px;
        }
        .flag.EG {
          background-position: 0 -952px;
        }
        .flag.EH {
          background-position: 0 -966px;
        }
        .flag.ER {
          background-position: 0 -980px;
        }
        .flag.ES {
          background-position: 0 -994px;
        }
        .flag.ET {
          background-position: 0 -1008px;
        }
        .flag.EU {
          background-position: 0 -1022px;
        }
        .flag.FI {
          background-position: 0 -1036px;
        }
        .flag.FJ {
          background-position: 0 -1050px;
        }
        .flag.FK {
          background-position: 0 -1064px;
        }
        .flag.FM {
          background-position: 0 -1078px;
        }
        .flag.FO {
          background-position: 0 -1092px;
        }
        .flag.FR {
          background-position: 0 -1106px;
        }
        .flag.GA {
          background-position: 0 -1120px;
        }
        .flag.GB {
          background-position: 0 -1134px;
        }
        .flag.GD {
          background-position: 0 -1148px;
        }
        .flag.GE {
          background-position: 0 -1162px;
        }
        .flag.GF {
          background-position: 0 -1176px;
        }
        .flag.GG {
          background-position: 0 -1190px;
        }
        .flag.GH {
          background-position: 0 -1204px;
        }
        .flag.GI {
          background-position: 0 -1218px;
        }
        .flag.GL {
          background-position: 0 -1232px;
        }
        .flag.GM {
          background-position: 0 -1246px;
        }
        .flag.GN {
          background-position: 0 -1260px;
        }
        .flag.GP {
          background-position: 0 -1274px;
        }
        .flag.GQ {
          background-position: 0 -1288px;
        }
        .flag.GR {
          background-position: 0 -1302px;
        }
        .flag.GS {
          background-position: 0 -1316px;
        }
        .flag.GT {
          background-position: 0 -1330px;
        }
        .flag.GU {
          background-position: 0 -1344px;
        }
        .flag.GW {
          background-position: 0 -1358px;
        }
        .flag.GY {
          background-position: 0 -1372px;
        }
        .flag.HK {
          background-position: 0 -1386px;
        }
        .flag.HM {
          background-position: 0 -1400px;
        }
        .flag.HN {
          background-position: 0 -1414px;
        }
        .flag.HR {
          background-position: 0 -1428px;
        }
        .flag.HT {
          background-position: 0 -1442px;
        }
        .flag.HU {
          background-position: 0 -1456px;
        }
        .flag.IC {
          background-position: 0 -1470px;
        }
        .flag.ID {
          background-position: 0 -1484px;
        }
        .flag.IE {
          background-position: 0 -1498px;
        }
        .flag.IL {
          background-position: 0 -1512px;
        }
        .flag.IM {
          background-position: 0 -1526px;
        }
        .flag.IN {
          background-position: 0 -1540px;
        }
        .flag.IO {
          background-position: 0 -1554px;
        }
        .flag.IQ {
          background-position: 0 -1568px;
        }
        .flag.IR {
          background-position: 0 -1582px;
        }
        .flag.IS {
          background-position: 0 -1596px;
        }
        .flag.IT {
          background-position: 0 -1610px;
        }
        .flag.JE {
          background-position: 0 -1624px;
        }
        .flag.JM {
          background-position: 0 -1638px;
        }
        .flag.JO {
          background-position: 0 -1652px;
        }
        .flag.JP {
          background-position: 0 -1666px;
        }
        .flag.KE {
          background-position: 0 -1680px;
        }
        .flag.KG {
          background-position: 0 -1694px;
        }
        .flag.KH {
          background-position: 0 -1708px;
        }
        .flag.KI {
          background-position: 0 -1722px;
        }
        .flag.KM {
          background-position: 0 -1736px;
        }
        .flag.KN {
          background-position: 0 -1750px;
        }
        .flag.KP {
          background-position: 0 -1764px;
        }
        .flag.KR {
          background-position: 0 -1778px;
        }
        .flag.KW {
          background-position: 0 -1792px;
        }
        .flag.AD {
          background-position: 0 -1806px;
        }
        .flag.KZ {
          background-position: 0 -1820px;
        }
        .flag.LA {
          background-position: 0 -1834px;
        }
        .flag.LB {
          background-position: 0 -1848px;
        }
        .flag.LC {
          background-position: 0 -1862px;
        }
        .flag.LI {
          background-position: 0 -1876px;
        }
        .flag.LK {
          background-position: 0 -1890px;
        }
        .flag.LR {
          background-position: 0 -1904px;
        }
        .flag.LS {
          background-position: 0 -1918px;
        }
        .flag.LT {
          background-position: 0 -1932px;
        }
        .flag.LU {
          background-position: 0 -1946px;
        }
        .flag.LV {
          background-position: 0 -1960px;
        }
        .flag.LY {
          background-position: 0 -1974px;
        }
        .flag.MA {
          background-position: 0 -1988px;
        }
        .flag.MC {
          background-position: 0 -2002px;
        }
        .flag.MD {
          background-position: 0 -2016px;
        }
        .flag.ME {
          background-position: 0 -2030px;
        }
        .flag.MF {
          background-position: 0 -2044px;
        }
        .flag.MG {
          background-position: 0 -2058px;
        }
        .flag.MH {
          background-position: 0 -2072px;
        }
        .flag.MK {
          background-position: 0 -2086px;
        }
        .flag.ML {
          background-position: 0 -2100px;
        }
        .flag.MM {
          background-position: 0 -2114px;
        }
        .flag.MN {
          background-position: 0 -2128px;
        }
        .flag.MO {
          background-position: 0 -2142px;
        }
        .flag.MP {
          background-position: 0 -2156px;
        }
        .flag.MQ {
          background-position: 0 -2170px;
        }
        .flag.MR {
          background-position: 0 -2184px;
        }
        .flag.MS {
          background-position: 0 -2198px;
        }
        .flag.MT {
          background-position: 0 -2212px;
        }
        .flag.MU {
          background-position: 0 -2226px;
        }
        .flag.MV {
          background-position: 0 -2240px;
        }
        .flag.MW {
          background-position: 0 -2254px;
        }
        .flag.MX {
          background-position: 0 -2268px;
        }
        .flag.MY {
          background-position: 0 -2282px;
        }
        .flag.MZ {
          background-position: 0 -2296px;
        }
        .flag.NA {
          background-position: 0 -2310px;
        }
        .flag.NC {
          background-position: 0 -2324px;
        }
        .flag.NE {
          background-position: 0 -2338px;
        }
        .flag.NF {
          background-position: 0 -2352px;
        }
        .flag.NG {
          background-position: 0 -2366px;
        }
        .flag.NI {
          background-position: 0 -2380px;
        }
        .flag.NL {
          background-position: 0 -2394px;
        }
        .flag.NO {
          background-position: 0 -2408px;
        }
        .flag.NP {
          background-position: 0 -2422px;
        }
        .flag.NR {
          background-position: 0 -2436px;
        }
        .flag.NU {
          background-position: 0 -2450px;
        }
        .flag.NZ {
          background-position: 0 -2464px;
        }
        .flag.OM {
          background-position: 0 -2478px;
        }
        .flag.PA {
          background-position: 0 -2492px;
        }
        .flag.PE {
          background-position: 0 -2506px;
        }
        .flag.PF {
          background-position: 0 -2520px;
        }
        .flag.PG {
          background-position: 0 -2534px;
        }
        .flag.PH {
          background-position: 0 -2548px;
        }
        .flag.PK {
          background-position: 0 -2562px;
        }
        .flag.PL {
          background-position: 0 -2576px;
        }
        .flag.PM {
          background-position: 0 -2590px;
        }
        .flag.PN {
          background-position: 0 -2604px;
        }
        .flag.PR {
          background-position: 0 -2618px;
        }
        .flag.PS {
          background-position: 0 -2632px;
        }
        .flag.PT {
          background-position: 0 -2646px;
        }
        .flag.PW {
          background-position: 0 -2660px;
        }
        .flag.PY {
          background-position: 0 -2674px;
        }
        .flag.QA {
          background-position: 0 -2688px;
        }
        .flag.RE {
          background-position: 0 -2702px;
        }
        .flag.RO {
          background-position: 0 -2716px;
        }
        .flag.RS {
          background-position: 0 -2730px;
        }
        .flag.RU {
          background-position: 0 -2744px;
        }
        .flag.RW {
          background-position: 0 -2758px;
        }
        .flag.SA {
          background-position: 0 -2772px;
        }
        .flag.SB {
          background-position: 0 -2786px;
        }
        .flag.SC {
          background-position: 0 -2800px;
        }
        .flag.SD {
          background-position: 0 -2814px;
        }
        .flag.SE {
          background-position: 0 -2828px;
        }
        .flag.SG {
          background-position: 0 -2842px;
        }
        .flag.SH {
          background-position: 0 -2856px;
        }
        .flag.SI {
          background-position: 0 -2870px;
        }
        .flag.SJ {
          background-position: 0 -2884px;
        }
        .flag.SK {
          background-position: 0 -2898px;
        }
        .flag.SL {
          background-position: 0 -2912px;
        }
        .flag.SM {
          background-position: 0 -2926px;
        }
        .flag.SN {
          background-position: 0 -2940px;
        }
        .flag.SO {
          background-position: 0 -2954px;
        }
        .flag.SR {
          background-position: 0 -2968px;
        }
        .flag.SS {
          background-position: 0 -2982px;
        }
        .flag.ST {
          background-position: 0 -2996px;
        }
        .flag.SV {
          background-position: 0 -3010px;
        }
        .flag.SX {
          background-position: 0 -3024px;
        }
        .flag.SY {
          background-position: 0 -3038px;
        }
        .flag.SZ {
          background-position: 0 -3052px;
        }
        .flag.TA {
          background-position: 0 -3066px;
        }
        .flag.TC {
          background-position: 0 -3080px;
        }
        .flag.TD {
          background-position: 0 -3094px;
        }
        .flag.TF {
          background-position: 0 -3108px;
        }
        .flag.TG {
          background-position: 0 -3122px;
        }
        .flag.TH {
          background-position: 0 -3136px;
        }
        .flag.TJ {
          background-position: 0 -3150px;
        }
        .flag.TK {
          background-position: 0 -3164px;
        }
        .flag.TL {
          background-position: 0 -3178px;
        }
        .flag.TM {
          background-position: 0 -3192px;
        }
        .flag.TN {
          background-position: 0 -3206px;
        }
        .flag.TO {
          background-position: 0 -3220px;
        }
        .flag.TR {
          background-position: 0 -3234px;
        }
        .flag.TT {
          background-position: 0 -3248px;
        }
        .flag.TV {
          background-position: 0 -3262px;
        }
        .flag.TW {
          background-position: 0 -3276px;
        }
        .flag.TZ {
          background-position: 0 -3290px;
        }
        .flag.UA {
          background-position: 0 -3304px;
        }
        .flag.UG {
          background-position: 0 -3318px;
        }
        .flag.UM {
          background-position: 0 -3332px;
        }
        .flag.UN {
          background-position: 0 -3346px;
        }
        .flag.US {
          background-position: 0 -3360px;
        }
        .flag.UY {
          background-position: 0 -3374px;
        }
        .flag.UZ {
          background-position: 0 -3388px;
        }
        .flag.VA {
          background-position: 0 -3402px;
        }
        .flag.VC {
          background-position: 0 -3416px;
        }
        .flag.VE {
          background-position: 0 -3430px;
        }
        .flag.VG {
          background-position: 0 -3444px;
        }
        .flag.VI {
          background-position: 0 -3458px;
        }
        .flag.VN {
          background-position: 0 -3472px;
        }
        .flag.VU {
          background-position: 0 -3486px;
        }
        .flag.WF {
          background-position: 0 -3500px;
        }
        .flag.WS {
          background-position: 0 -3514px;
        }
        .flag.XK {
          background-position: 0 -3528px;
        }
        .flag.YE {
          background-position: 0 -3542px;
        }
        .flag.YT {
          background-position: 0 -3556px;
        }
        .flag.ZA {
          background-position: 0 -3570px;
        }
        .flag.ZM {
          background-position: 0 -3584px;
        }
        .flag.ZW {
          background-position: 0 -3598px;
        }
      }
    `,
  ],
  providers: [
    CountryCode,
    { provide: MatFormFieldControl, useExisting: PhoneInputComponent },
    {
      provide: NG_VALIDATORS,
      useValue: phoneNumberValidator,
      multi: true,
    },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhoneInputComponent
  implements MatFormFieldControl<string>, ControlValueAccessor
{
  private readonly _countryCodeData = inject(CountryCode);
  private readonly _focusMonitor = inject(FocusMonitor);
  private readonly _elementRef = inject(ElementRef<HTMLElement>);
  private readonly _matMenu = viewChild.required(MatMenu);
  protected readonly menuSearchInput =
    viewChild<ElementRef<HTMLInputElement>>('menuSearchInput');
  private readonly _focusable = viewChild.required('focusable');

  stateChanges = new Subject<void>();
  focused = false;
  touched = false;

  countryChanged = output<ICountry>();
  onKeyDown = output<KeyboardEvent>();
  onBlur = output<void>();

  autocomplete = input<'off' | 'tel'>('off');
  cssClass = input<string>('');
  maxLength = input<number>(15);
  name = input<string>('');
  onlyCountries = input<string[]>([]);
  preferredCountries = input<string[], string>([], {
    transform: (v: string) => coerceArray(v),
  });
  searchPlaceholder = input<string>('Search ...');
  enablePlaceholder = input(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  enableSearch = input(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });
  resetOnChange = input(false, {
    transform: (v: string | boolean) => coerceBooleanProperty(v),
  });

  @Input()
  set format(value: PhoneNumberFormat) {
    this._format = value;
    this.phoneNumber = this.formattedPhoneNumber();
    this.stateChanges.next();
  }
  get format(): PhoneNumberFormat {
    return this._format;
  }

  private _required = false;
  @Input({ transform: booleanAttribute })
  set required(value: boolean) {
    this._required = coerceBooleanProperty(value);
    this.stateChanges.next();
  }
  get required(): boolean {
    return this._required;
  }

  private _disabled = false;
  @Input({ alias: 'disabled', transform: booleanAttribute })
  set disabled(value: boolean) {
    this._disabled = coerceBooleanProperty(value);
    this.stateChanges.next();
  }
  get disabled(): boolean {
    return this._disabled;
  }

  get empty(): boolean {
    return !this.phoneNumber;
  }

  static nextId = 0;
  @HostBinding()
  id = `d-phone-input-${PhoneInputComponent.nextId++}`;

  @HostBinding('class.floating')
  get shouldLabelFloat(): boolean {
    return this.focused || !this.empty;
  }

  @Input()
  get placeholder() {
    return this._placeholder || '';
  }
  set placeholder(plh) {
    this._placeholder = plh;
    this.stateChanges.next();
  }
  private _placeholder: string = '';

  @Input('aria-describedby') userAriaDescribedBy = '';

  phoneNumber?: E164Number | NationalNumber = '' as E164Number | NationalNumber;
  allCountries = signal<ICountry[]>([]);
  preferredCountriesInDropDown = signal<ICountry[]>([]);
  selectedCountry = signal<ICountry | null>(null);
  numberInstance?: PhoneNumber;
  value: any;
  searchCriteria?: string;

  private _previousFormattedNumber?: string;
  private _format: PhoneNumberFormat = 'default';

  onTouched = () => {};
  propagateChange = (_: any) => {};

  errorState: boolean = false;

  constructor(
    @Optional() @Self() public ngControl: NgControl,
    @Optional() private _parentForm: NgForm,
    @Optional() private _parentFormGroup: FormGroupDirective,
    @Optional() private _errorStateMatcher: ErrorStateMatcher
  ) {
    this._focusMonitor.monitor(this._elementRef, true).subscribe((origin) => {
      if (this.focused && !origin) {
        this.onTouched();
        this.touched = true;
        this.onBlur.emit();
      }
      this.focused = !!origin;
      this.stateChanges.next();
    });

    if (ngControl != null) {
      ngControl.valueAccessor = this;
    }
  }

  ngOnInit(): void {
    this.fetchCountryData();

    if (this.preferredCountries()?.length) {
      this.preferredCountries()!.forEach((iso2) => {
        const preferredCountry = this.allCountries()
          .filter((c) => {
            return c.iso2 === iso2;
          })
          .shift();

        if (preferredCountry)
          this.preferredCountriesInDropDown.update((countries) => [
            ...countries,
            preferredCountry,
          ]);
      });
    }

    if (this.onlyCountries()?.length) {
      this.allCountries.update((countries) => [
        ...countries.filter((c) => this.onlyCountries()!.includes(c.iso2)),
      ]);
    }

    if (this.numberInstance && this.numberInstance.country) {
      // If an existing number is present, we use it to determine selectedCountry
      this.selectedCountry.set(this.getCountry(this.numberInstance.country));
    } else {
      if (this.preferredCountriesInDropDown()?.length) {
        this.selectedCountry.set(this.preferredCountriesInDropDown()[0]);
      } else {
        this.selectedCountry.set(this.allCountries()[0]);
      }
    }

    this.countryChanged.emit(this.selectedCountry()!);
    this.stateChanges.next();
  }

  ngDoCheck(): void {
    if (this.ngControl) {
      const oldState = this.errorState;
      const newState = this._errorStateMatcher.isErrorState(
        this.ngControl.control,
        this._parentForm
      );

      this.errorState =
        (newState &&
          (!this.ngControl.control?.value ||
            this.ngControl.control?.touched)) ||
        (!this.focused ? newState : false);

      if (oldState !== newState) {
        this.errorState = newState;
        this.stateChanges.next();
      }
    }

    if (this.touched) {
      return;
    }

    if (this.ngControl && this.ngControl.control?.touched) {
      this.touched = true;
      this.onTouched();
      this.stateChanges.next();
    }
  }

  onPhoneNumberChange(): void {
    if (!this.phoneNumber) this.value = null;
    else
      try {
        this.numberInstance = parsePhoneNumberFromString(
          this.phoneNumber.toString(),
          this.selectedCountry()!.iso2.toUpperCase() as CC
        );

        this.formatAsYouTypeIfEnabled();
        this.value = this.numberInstance?.number;
        if (!this.value) throw new Error('Incorrect phone number');

        if (this.numberInstance && this.numberInstance.isValid()) {
          if (this.phoneNumber !== this.formattedPhoneNumber()) {
            this.phoneNumber = this.formattedPhoneNumber();
          }
          if (
            this.selectedCountry()!.iso2 !== this.numberInstance.country &&
            this.numberInstance.country
          ) {
            this.selectedCountry.set(
              this.getCountry(this.numberInstance.country)
            );
            this.countryChanged.emit(this.selectedCountry()!);
          }
        }
      } catch (e) {
        // if no possible numbers are there,
        // then the full number is passed so that validator could be triggered and proper error could be shown
        this.value = this.formattedPhoneNumber().toString();
      }

    this.propagateChange(this.value);
  }

  onCountrySelect(country: ICountry, el: any): void {
    if (this.phoneNumber) {
      this.phoneNumber = this.numberInstance?.nationalNumber;
    }
    if (this.selectedCountry() !== country) {
      this.reset();
    }

    this.selectedCountry.set(country);
    this.countryChanged.emit(this.selectedCountry()!);

    this.onPhoneNumberChange();
    el.focus();
  }

  onInputKeyPress(event: any): void {
    const pattern = /[0-9+\- ]/;
    if (!pattern.test(event.key)) {
      event.preventDefault();
    }
  }

  onInputKeyDown(event: any): void {
    this.onKeyDown.emit(event);
  }

  registerOnChange(fn: any): void {
    this.propagateChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.stateChanges.next(undefined);
  }

  writeValue(value: any): void {
    if (value) {
      this.numberInstance = parsePhoneNumberFromString(value);
      if (this.numberInstance) {
        const countryCode = this.numberInstance.country;
        this.phoneNumber = this.formattedPhoneNumber();

        if (!countryCode) return;

        this.selectedCountry.set(this.getCountry(countryCode));
        if (
          this.selectedCountry()!.dialCode &&
          !this.preferredCountries()!.includes(this.selectedCountry()!.iso2)
        ) {
          this.preferredCountriesInDropDown.update((countries) => [
            ...countries,
            this.selectedCountry()!,
          ]);
        }
        this.countryChanged.emit(this.selectedCountry()!);

        // Initial value is set
        this.stateChanges.next();
      } else {
        this.phoneNumber = value;
        this.stateChanges.next(undefined);
      }
    }
    // Angular bug
    // else if (this.phoneNumber !== '') {
    //   this.reset()
    // }

    // Value is set from outside using setValue()
  }

  setDescribedByIds(ids: string[]): void {
    const controlElement =
      this._elementRef.nativeElement.querySelector('.d-phone-input')!;
    controlElement.setAttribute('aria-describedby', ids.join(' '));
  }

  onContainerClick(event: MouseEvent): void {
    if ((event.target as Element).tagName.toLowerCase() !== 'input') {
      this._elementRef.nativeElement.querySelector('input')!.focus();
    }
  }

  reset() {
    this.phoneNumber = '' as E164Number | NationalNumber;
    this.propagateChange(null);

    this.stateChanges.next();
  }

  getCountry(code: CC): ICountry {
    return (this.allCountries().find((c) => c.iso2 === code.toLowerCase()) || {
      name: 'UN',
      iso2: 'UN',
      dialCode: undefined,
      priority: 0,
      areaCodes: undefined,
      flagClass: 'UN',
      placeHolder: '',
    }) as ICountry;
  }

  protected fetchCountryData(): void {
    const countries: ICountry[] = [];
    this._countryCodeData.allCountries.forEach((c) => {
      const country: ICountry = {
        name: c[0].toString(),
        iso2: c[1].toString(),
        dialCode: c[2].toString(),
        priority: +c[3] || 0,
        areaCodes: (c[4] as string[]) || undefined,
        flagClass: c[1].toString().toUpperCase(),
        placeHolder: '',
      };

      if (this.enablePlaceholder()) {
        country.placeHolder = this._getPhoneNumberPlaceHolder(
          country.iso2.toUpperCase()
        );
      }

      countries.push(country);
    });

    this.allCountries.set(countries);
  }

  private formattedPhoneNumber(): E164Number | NationalNumber {
    if (!this.numberInstance) {
      return (this.phoneNumber?.toString() || '') as
        | E164Number
        | NationalNumber;
    }
    switch (this.format) {
      case 'national':
        return this.numberInstance.formatNational() as
          | E164Number
          | NationalNumber;
      case 'international':
        return this.numberInstance.formatInternational() as
          | E164Number
          | NationalNumber;
      default:
        return this.numberInstance.nationalNumber.toString() as
          | E164Number
          | NationalNumber;
    }
  }

  private _getPhoneNumberPlaceHolder(countryISOCode: any): string | undefined {
    try {
      return getExampleNumber(countryISOCode, Examples)?.number;
    } catch (e) {
      return e as any;
    }
  }

  private formatAsYouTypeIfEnabled(): void {
    if (this.format === 'default') {
      return;
    }
    const asYouType: AsYouType = new AsYouType(
      this.selectedCountry()!.iso2.toUpperCase() as CC
    );
    // To avoid caret positioning we apply formatting only if the caret is at the end:
    if (!this.phoneNumber) return;

    if (
      this.phoneNumber
        ?.toString()
        .startsWith(this._previousFormattedNumber || '')
    ) {
      this.phoneNumber = asYouType.input(this.phoneNumber.toString()) as
        | E164Number
        | NationalNumber;
    }
    this._previousFormattedNumber = this.phoneNumber.toString();
  }

  ngOnDestroy() {
    this.stateChanges.complete();
    this._focusMonitor.stopMonitoring(this._elementRef);
  }
}
