import { NextResponse } from 'next/server'
import { supabase } from '../../lib/supabase'

export async function GET() {
  const { data, error } = await supabase
    .from('cortes')
    .select(`*, categorias_corte(*)`)
    .eq('activo', true)
    .order('nombre')

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const body = await request.json()
  const { corte_id, precio } = body

  if (!corte_id || precio === undefined || precio < 0) {
    return NextResponse.json(
      { error: 'Se requiere corte_id y un precio válido (>= 0)' },
      { status: 400 }
    )
  }

  const { data, error } = await supabase
    .from('cortes')
    .update({ precio_referencia: precio })
    .eq('id', corte_id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}
