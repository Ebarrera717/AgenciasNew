import { NextRequest, NextResponse } from 'next/server'
import { requireActingUserId, MissingActingUserError } from '@/lib/acting-user'
import {
  listAutoProductRules,
  saveAutoProductRule,
  toggleAutoProductRule,
  deleteAutoProductRule,
  getAutoProductRuleHistory,
  assertAutoProductPermission,
  AutoProductPermissionError,
} from '@/lib/auto-products-engine'

export const dynamic = 'force-dynamic'

function isAuthError(e: any) {
  return e instanceof MissingActingUserError || e instanceof AutoProductPermissionError
}

export async function GET(req: NextRequest) {
  try {
    const userId = await requireActingUserId(req)
    const { searchParams } = new URL(req.url)
    if (searchParams.get('history') === 'true') {
      await assertAutoProductPermission(userId, ['autoProducts.history'])
      const ruleId = searchParams.get('ruleId')
      const history = await getAutoProductRuleHistory(ruleId ? Number(ruleId) : null)
      return NextResponse.json({ success: true, history })
    }
    await assertAutoProductPermission(userId, ['autoProducts.view'])
    const rules = await listAutoProductRules({
      scope: searchParams.get('scope'),
      clientId: searchParams.get('clientId') ? Number(searchParams.get('clientId')) : null,
      baseProductId: searchParams.get('baseProductId') ? Number(searchParams.get('baseProductId')) : null,
      onlyActive: searchParams.get('onlyActive') === 'true',
    })
    return NextResponse.json({ success: true, rules })
  } catch (e: any) {
    if (isAuthError(e)) {
      return NextResponse.json({ message: e.message }, { status: 403 })
    }
    console.error('[AUTO_PRODUCTS_GET]', e)
    return NextResponse.json({ message: e?.message || 'Error consultando productos automáticos.' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = await requireActingUserId(req)
    const body = await req.json()
    const required = String(body?.scope || '').toUpperCase() === 'CLIENT'
      ? ['autoProducts.create', 'autoProducts.clientRules']
      : ['autoProducts.create']
    await assertAutoProductPermission(userId, required, { requireAll: true })
    const result = await saveAutoProductRule(body, userId)
    return NextResponse.json({ success: true, ...result })
  } catch (e: any) {
    if (isAuthError(e)) {
      return NextResponse.json({ message: e.message }, { status: 403 })
    }
    console.error('[AUTO_PRODUCTS_POST]', e)
    return NextResponse.json({ message: e?.message || 'Error guardando regla.' }, { status: 400 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const userId = await requireActingUserId(req)
    const body = await req.json()
    if (body.toggleOnly === true && body.id) {
      await assertAutoProductPermission(userId, ['autoProducts.toggle'])
      const result = await toggleAutoProductRule(Number(body.id), Boolean(body.isActive), userId)
      return NextResponse.json(result)
    }
    const required = String(body?.scope || '').toUpperCase() === 'CLIENT'
      ? ['autoProducts.edit', 'autoProducts.clientRules']
      : ['autoProducts.edit']
    await assertAutoProductPermission(userId, required, { requireAll: true })
    const result = await saveAutoProductRule(body, userId)
    return NextResponse.json({ success: true, ...result })
  } catch (e: any) {
    if (isAuthError(e)) {
      return NextResponse.json({ message: e.message }, { status: 403 })
    }
    console.error('[AUTO_PRODUCTS_PUT]', e)
    return NextResponse.json({ message: e?.message || 'Error actualizando regla.' }, { status: 400 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const userId = await requireActingUserId(req)
    await assertAutoProductPermission(userId, ['autoProducts.edit'])
    const { searchParams } = new URL(req.url)
    const id = Number(searchParams.get('id'))
    if (!(id > 0)) return NextResponse.json({ message: 'ID inválido.' }, { status: 400 })
    await deleteAutoProductRule(id, userId)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    if (isAuthError(e)) {
      return NextResponse.json({ message: e.message }, { status: 403 })
    }
    console.error('[AUTO_PRODUCTS_DELETE]', e)
    return NextResponse.json({ message: e?.message || 'Error eliminando regla.' }, { status: 500 })
  }
}
