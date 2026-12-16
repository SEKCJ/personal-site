// Shared checks for the `meta` export of MDX files in content/. MDX exports are
// untyped at compile time, so loaders validate them and fail the build with the
// file name instead of rendering empty or broken pages.

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== ''

export function contentError (file: string, problem: string): never {
  throw new Error(`${file}: ${problem}`)
}
