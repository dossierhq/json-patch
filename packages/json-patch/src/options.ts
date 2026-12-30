/** Throw for an option `caller` does not have: a misspelled one must not be ignored. */
export function checkOptionNames(
  options: object,
  names: ReadonlySet<string>,
  caller: string,
): void {
  for (const name of Object.keys(options)) {
    if (!names.has(name)) throw new RangeError(`Unknown ${caller} option: ${name}`);
  }
}

/** A boolean option's value, false when it is left out. */
export function flag(value: boolean | undefined, name: string, caller: string): boolean {
  if (value !== undefined && typeof value !== "boolean") {
    throw new RangeError(`The ${caller} option ${name} must be a boolean`);
  }
  return value === true;
}
