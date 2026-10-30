import { Pipe, PipeTransform } from '@angular/core';

/**
 * MapPipe extracts a specific property from each object in an array
 * and concatenates the results into a single string for display.
 * 
 * Usage in template:
 *  {{ someArray | map:'name':1:', ' }}
 * 
 * Parameters:
 * - value: The input array of objects.
 * - property: The object property to extract from each element.
 * - startIndex: Optional index to start extraction from (default is 0).
 * - separator: Optional string to separate the results (default is ', ').
 * 
 * Returns:
 * - Concatenated string of the extracted property values.
 * - Returns empty string if input is not a valid array.
 */
@Pipe({
  name: 'map',
})
export class MapPipe implements PipeTransform {
  transform(
    value: any[],
    property: string,
    startIndex: number = 0,
    separator: string = ', '
  ): string {
    if (!Array.isArray(value)) return '';
    return value
      .map((v) => v?.[property])
      .slice(startIndex)
      .join(separator);
  }
}
