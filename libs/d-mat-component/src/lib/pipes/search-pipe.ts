import { Pipe, PipeTransform } from '@angular/core'
import { ICountry } from '../components/phone-input/phone-input.component'

/**
 * Pipe used to filter a list of countries based on a search query.
 *
 * This pipe is designed specifically for use with the `PhoneInputComponent`.
 * It enables dynamic filtering of countries by name, dial code, and area codes.
 */
@Pipe({
  name: 'search',
})
export class PhoneNumberSearchPipe implements PipeTransform {
  transform(countries: ICountry[], searchCriteria?: string): ICountry[] {
    if (!searchCriteria || searchCriteria === '') {
      return countries
    }

    return countries.filter((country) => {
      return `${country.name}+${country.dialCode}${
        country.areaCodes ? country.areaCodes.join(',') : ''
      }`
        .toLowerCase()
        .includes(searchCriteria.toLowerCase())
    })
  }
}
