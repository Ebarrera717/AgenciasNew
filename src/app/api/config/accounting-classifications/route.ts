import { NextRequest, NextResponse } from 'next/server'
import { withAgencyDB, type DB } from '@/lib/agency-db'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'

export const dynamic = 'force-dynamic'

function normalizeTreatment(raw?: string | null): 'OWN' | 'INTERMEDIARY' | 'MIXED' {
  const v = String(raw || '').trim().toUpperCase()
  if (v === 'INTERMEDIARY') return 'INTERMEDIARY'
  if (v === 'MIXED') return 'MIXED'
  return 'OWN'
}

export async function GET(req: NextRequest) {
  try {
    const includeInactive = new URL(req.url).searchParams.get('includeInactive') === 'true'
    const rows = await withAgencyDB(false, async (db: DB) => {
      const [tbl] = await db.query(
        db.ms
          ? "SELECT OBJECT_ID('dbo.AccountingClassification','U') AS ok"
          : `SELECT to_regclass('public."AccountingClassification"')::text AS ok`
      )
      if (!tbl?.ok) return []
      const activeClause = includeInactive ? '' : `WHERE c."isActive" = ${db.ms ? 1 : 'true'}`
      return db.query(
        `SELECT c.id, c.code, c.name, c.treatment, c."incomeAccount", c."costAccount",
                c."thirdPartyAccount", c.description, c."isDefault", c."isActive",
                (SELECT COUNT(*) FROM @schema."Product" p WHERE p."accountingClassificationId" = c.id) AS "productCount"
         FROM @schema."AccountingClassification" c
         ${activeClause}
         ORDER BY c."isDefault" DESC, c.name ASC`
      )
    })
    const normalized = (rows || []).map((r: any) => ({
      ...r,
      isDefault: r.isDefault === true || r.isDefault === 1,
      isActive: r.isActive !== false && r.isActive !== 0,
      productCount: Number(r.productCount || 0),
    }))
    return NextResponse.json(normalized)
  } catch (err: any) {
    console.error('[ACC_CLASSIFICATIONS_GET]', err)
    return NextResponse.json({ message: err?.message || 'Error consultando clasificaciones contables.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireActingUserId(req)
    const body = await req.json()

    // Acción especial: asignación en lote a múltiples productos
    if (body?.action === 'assignBatch') {
      const classificationId = body.classificationId ? Number(body.classificationId) : null
      const productIds: number[] = Array.isArray(body.productIds)
        ? Array.from(new Set(body.productIds.map((x: any) => Number(x)).filter((n: number) => Number.isSafeInteger(n) && n > 0)))
        : []
      if (productIds.length === 0) {
        return NextResponse.json({ message: 'Seleccione al menos un producto.' }, { status: 400 })
      }
      await withAgencyDB(true, async (db: DB) => {
        let cls: any = null
        if (classificationId && classificationId > 0) {
          const [found] = await db.query(
            'SELECT id, treatment, "incomeAccount", "costAccount", "thirdPartyAccount" FROM @schema."AccountingClassification" WHERE id = ?',
            classificationId
          )
          if (!found) throw new Error('Clasificación contable no encontrada.')
          cls = found
        }
        const placeholders = productIds.map(() => '?').join(', ')
        if (cls) {
          await db.query(
            `UPDATE @schema."Product"
             SET "accountingClassificationId" = ?,
                 "accountingTreatment" = ?,
                 "incomeAccount" = COALESCE(NULLIF(?, ''), "incomeAccount"),
                 "costAccount" = COALESCE(NULLIF(?, ''), "costAccount"),
                 "thirdPartyAccount" = COALESCE(NULLIF(?, ''), "thirdPartyAccount")
             WHERE id IN (${placeholders})`,
            cls.id,
            cls.treatment,
            cls.incomeAccount || '',
            cls.costAccount || '',
            cls.thirdPartyAccount || '',
            ...productIds
          )
        } else {
          await db.query(
            `UPDATE @schema."Product"
             SET "accountingClassificationId" = NULL
             WHERE id IN (${placeholders})`,
            ...productIds
          )
        }
      })
      return NextResponse.json({
        success: true,
        updatedCount: productIds.length,
        message: `Clasificación aplicada a ${productIds.length} producto(s).`,
      })
    }

    const code = String(body.code || '').trim().toUpperCase().slice(0, 40)
    const name = String(body.name || '').trim().slice(0, 150)
    if (!code || !name) {
      return NextResponse.json({ message: 'Código y nombre son obligatorios.' }, { status: 400 })
    }
    const treatment = normalizeTreatment(body.treatment)
    const incomeAccount = body.incomeAccount ? String(body.incomeAccount).trim().slice(0, 30) : null
    const costAccount = body.costAccount ? String(body.costAccount).trim().slice(0, 30) : null
    const thirdPartyAccount = body.thirdPartyAccount ? String(body.thirdPartyAccount).trim().slice(0, 30) : null
    const description = body.description ? String(body.description).trim().slice(0, 300) : null
    const isDefault = body.isDefault === true || body.isDefault === 1
    const isActive = body.isActive !== false && body.isActive !== 0

    const created = await withAgencyDB(true, async (db: DB) => {
      if (isDefault) {
        await db.query(`UPDATE @schema."AccountingClassification" SET "isDefault" = ${db.ms ? 0 : 'false'}`)
      }
      const rows = await db.query(
        db.ms
          ? `INSERT INTO dbo.[AccountingClassification] ([code], [name], [treatment], [incomeAccount], [costAccount], [thirdPartyAccount], [description], [isDefault], [isActive])
             OUTPUT INSERTED.*
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
          : `INSERT INTO public."AccountingClassification" (code, name, treatment, "incomeAccount", "costAccount", "thirdPartyAccount", description, "isDefault", "isActive")
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             RETURNING *`,
        code, name, treatment, incomeAccount, costAccount, thirdPartyAccount, description,
        db.ms ? (isDefault ? 1 : 0) : isDefault,
        db.ms ? (isActive ? 1 : 0) : isActive
      )
      return rows[0]
    })

    return NextResponse.json({ message: 'Clasificación contable creada.', item: created })
  } catch (err: any) {
    if (err instanceof MissingActingUserError) {
      return NextResponse.json({ message: err.message }, { status: 401 })
    }
    console.error('[ACC_CLASSIFICATIONS_POST]', err)
    return NextResponse.json({ message: err?.message || 'Error creando clasificación contable.' }, { status: 400 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireActingUserId(req)
    const body = await req.json()
    const id = Number(body.id)
    if (!(id > 0)) return NextResponse.json({ message: 'ID inválido.' }, { status: 400 })
    const code = String(body.code || '').trim().toUpperCase().slice(0, 40)
    const name = String(body.name || '').trim().slice(0, 150)
    if (!code || !name) {
      return NextResponse.json({ message: 'Código y nombre son obligatorios.' }, { status: 400 })
    }
    const treatment = normalizeTreatment(body.treatment)
    const incomeAccount = body.incomeAccount ? String(body.incomeAccount).trim().slice(0, 30) : null
    const costAccount = body.costAccount ? String(body.costAccount).trim().slice(0, 30) : null
    const thirdPartyAccount = body.thirdPartyAccount ? String(body.thirdPartyAccount).trim().slice(0, 30) : null
    const description = body.description ? String(body.description).trim().slice(0, 300) : null
    const isDefault = body.isDefault === true || body.isDefault === 1
    const isActive = body.isActive !== false && body.isActive !== 0

    await withAgencyDB(true, async (db: DB) => {
      if (isDefault) {
        await db.query(`UPDATE @schema."AccountingClassification" SET "isDefault" = ${db.ms ? 0 : 'false'} WHERE id <> ?`, id)
      }
      await db.query(
        `UPDATE @schema."AccountingClassification"
         SET code = ?, name = ?, treatment = ?, "incomeAccount" = ?, "costAccount" = ?,
             "thirdPartyAccount" = ?, description = ?, "isDefault" = ?, "isActive" = ?,
             "updatedAt" = ${db.ms ? 'GETDATE()' : 'CURRENT_TIMESTAMP'}
         WHERE id = ?`,
        code, name, treatment, incomeAccount, costAccount, thirdPartyAccount, description,
        db.ms ? (isDefault ? 1 : 0) : isDefault,
        db.ms ? (isActive ? 1 : 0) : isActive,
        id
      )
    })

    return NextResponse.json({ message: 'Clasificación contable actualizada.' })
  } catch (err: any) {
    if (err instanceof MissingActingUserError) {
      return NextResponse.json({ message: err.message }, { status: 401 })
    }
    console.error('[ACC_CLASSIFICATIONS_PUT]', err)
    return NextResponse.json({ message: err?.message || 'Error actualizando clasificación contable.' }, { status: 400 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireActingUserId(req)
    const id = Number(new URL(req.url).searchParams.get('id'))
    if (!(id > 0)) return NextResponse.json({ message: 'ID inválido.' }, { status: 400 })
    await withAgencyDB(true, async (db: DB) => {
      await db.query('UPDATE @schema."Product" SET "accountingClassificationId" = NULL WHERE "accountingClassificationId" = ?', id)
      await db.query('DELETE FROM @schema."AccountingClassification" WHERE id = ?', id)
    })
    return NextResponse.json({ message: 'Clasificación contable eliminada.' })
  } catch (err: any) {
    if (err instanceof MissingActingUserError) {
      return NextResponse.json({ message: err.message }, { status: 401 })
    }
    console.error('[ACC_CLASSIFICATIONS_DELETE]', err)
    return NextResponse.json({ message: err?.message || 'Error eliminando clasificación contable.' }, { status: 500 })
  }
}
