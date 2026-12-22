import prisma from './prisma'
import { getSQLServerConnection, isSQLServerMode } from './sqlserver'
export function adapter(ms: boolean, tx: any) {
  async function query(sql: string, ...args: any[]): Promise<any[]> {
    let n = 0
    const statement = sql
      .replace(/@schema\./g, ms ? 'dbo.' : 'public.')
      .replace(/\?/g, () => (ms ? '@v' + ++n : '$' + ++n))
    if (!ms) return tx.$queryRawUnsafe(statement, ...args)
    const req = tx.request()
    args.forEach((v, i) => req.input('v' + (i + 1), v))
    return (await req.query(statement)).recordset || []
  }
  return { ms, tx, query }
}
export type DB = ReturnType<typeof adapter>
export async function withAgencyDB<T>(write: boolean, run: (db: DB) => Promise<T>): Promise<T> {
  if (!isSQLServerMode())
    return prisma.$transaction((tx) => run(adapter(false, tx)), {
      timeout: 30000,
      isolationLevel: write ? 'Serializable' : 'RepeatableRead',
    })
  const pool = await getSQLServerConnection()
  const tx = pool.transaction()
  let rolled = false
  tx.on('rollback', () => {
    rolled = true
  })
  try {
    await tx.begin(write ? 4 : 2) // mssql SERIALIZABLE / READ_COMMITTED
    try {
      const result = await run(adapter(true, tx))
      await tx.commit()
      return result
    } catch (e) {
      if (!rolled) await tx.rollback()
      throw e
    }
  } finally {
    await pool.close()
  }
}
