import { NextResponse } from 'next/server'
import { supabase } from '../../../lib/supabase'
import { calcularRentabilidad, desposteToInput } from '../../../lib/calculos'

export async function GET(
  _request: Request,
  { params }: { params: { loteId: string } }
) {
  const { data, error } = await supabase
    .from('rentabilidad')
    .select('*')
    .eq('lote_id', params.loteId)
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 })
  }

  return NextResponse.json(data)
}

export async function POST(
  request: Request,
  { params }: { params: { loteId: string } }
) {
  const body = await request.json()

  // Si se envía el resultado precalculado (desde el frontend), úsalo directamente
  if (body.ingreso_bruto !== undefined) {
    const { data, error } = await supabase
      .from('rentabilidad')
      .upsert({ ...body, lote_id: params.loteId, calculado_at: new Date().toISOString() }, {
        onConflict: 'lote_id',
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  }

  // Si no, calcular desde cero con los datos del lote
  const { data: loteData, error: loteError } = await supabase
    .from('lotes')
    .select(`
      *,
      desposte(*, cortes(*, categorias_corte(*))),
      recuperaciones(*),
      canales_res(*)
    `)
    .eq('id', params.loteId)
    .single()

  if (loteError) {
    return NextResponse.json({ error: 'Lote no encontrado' }, { status: 404 })
  }

  const desposte = loteData.desposte ?? []
  const recuperaciones = (loteData.recuperaciones ?? []).reduce(
    (s: number, r: { valor: number }) => s + r.valor,
    0
  )
  const pesoCaliente = (loteData.canales_res ?? []).reduce(
    (s: number, c: { peso_caliente_kg: number }) => s + (c.peso_caliente_kg || 0),
    0
  )

  const resultado = calcularRentabilidad(params.loteId, {
    costoCopra: loteData.costo_total_compra,
    desposte: desposteToInput(desposte),
    recuperaciones,
    pesoCalienteTotal: pesoCaliente,
  })

  const { data, error } = await supabase
    .from('rentabilidad')
    .upsert({ ...resultado, calculado_at: new Date().toISOString() }, { onConflict: 'lote_id' })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
