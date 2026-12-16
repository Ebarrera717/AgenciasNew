export interface LicenseTarget {
  readonly destination: Readonly<{ provider: 'postgresql' | 'sqlserver'; database: string; id: string }>
}
type Parameters = Record<'LICENSE_KEY' | 'LICENSE_EXPIRATION_DATE' | 'AGENCY_NAME' | 'AGENCY_NIT', string>
interface LicenseSession {
  read(): Promise<Partial<Parameters>>
  write(values: Parameters, actingUserId?: number): Promise<void>
}
export class LicenseDestinationError extends Error {}
export function resolveLicenseTarget(env?: NodeJS.ProcessEnv): LicenseTarget
export function withLicenseSession<T>(
  target: LicenseTarget,
  run: (session: LicenseSession) => Promise<T>,
  env?: NodeJS.ProcessEnv,
): Promise<T>
