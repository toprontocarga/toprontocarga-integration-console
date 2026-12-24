/** Value of a page's search parameter (`?q=`): the first one when the URL repeats it. */
export type SearchParamValue = string | string[] | undefined;

export function firstParam(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
