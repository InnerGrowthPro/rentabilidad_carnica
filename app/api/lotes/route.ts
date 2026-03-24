import { NextResponse } from 'next/server'
import { supabase } from '../../lib/supabase'

export async function GET() {
  const { data, error } = await supabase
    .from('lotes')
    .select(`
      *,
      proveedores(id, nombre),
      tipos_animal(id, codigo, nombre),
      rentabilidad(*)
    `)
    .order('fecha_compra', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data)
}

export async function POST(request: Request) {
  const body = await request.json()

  const {
    numero_lote,
    fecha_compra,
    proveedor_id,
    tipo_animal_id,
    cantidad_reses,
    peso_en_pie_kg,
    precio_kg_pie,
    observaciones,
  } = body

  if (!numero_lote || !fecha_compra || !proveedor_id || !tipo_animal_id) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('lotes')
    .insert({
      numero_lote,
      fecha_compra,
      proveedor_id,
      tipo_animal_id,
      cantidad_reses,
      peso_en_pie_kg,
      precio_kg_pie,
      observaciones,
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json(data, { status: 201 })
}
