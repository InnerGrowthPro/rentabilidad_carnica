import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Lazy initialization to avoid build-time errors when env vars are not set
let _client: SupabaseClient | null = null

function getClient(): SupabaseClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) {
      throw new Error(
        'Supabase credentials missing. Copy .env.example → .env.local and fill in URL and ANON KEY.'
      )
    }
    _client = createClient(url, key)
  }
  return _client
}

// Proxy so callers can use `supabase.from(...)` etc. without change
export const supabase = new Proxy({} as SupabaseClient, {
  get(_t, prop) {
    return (getClient() as unknown as Record<string | symbol, unknown>)[prop]
  },
})

// ============================================================
// TYPES
// ============================================================

export type Proveedor = {
  id: string
  nombre: string
  nit?: string
  telefono?: string
  activo: boolean
}

export type TipoAnimal = {
  id: string
  codigo: string
  nombre: string
}

export type CategoriaCorte = {
  id: string
  nombre: string
}

export type Corte = {
  id: string
  codigo: string
  nombre: string
  categoria_id: string
  precio_referencia: number
  activo: boolean
  categorias_corte?: CategoriaCorte
}

export type Lote = {
  id: string
  numero_lote: string
  fecha_compra: string
  proveedor_id: string
  tipo_animal_id: string
  cantidad_reses: number
  peso_en_pie_kg: number
  precio_kg_pie: number
  costo_total_compra: number
  estado: 'activo' | 'finalizado'
  observaciones?: string
  created_at: string
  proveedores?: Proveedor
  tipos_animal?: TipoAnimal
  rentabilidad?: Rentabilidad
}

export type Desposte = {
  id: string
  lote_id: string
  corte_id: string
  kilos_obtenidos: number
  precio_kg_venta: number
  merma_desposte_kg: number
  ingreso_bruto: number
  cortes?: Corte
}

export type Rentabilidad = {
  id: string
  lote_id: string
  ingreso_bruto: number
  costo_total_compra: number
  utilidad_bruta: number
  total_mermas_valor: number
  gasto_operacional_pdv: number
  total_recuperaciones: number
  utilidad_neta: number
  rentabilidad_pct: number
  rendimiento_carnico_pct: number
  rendimiento_oseo_pct: number
  kilos_carnes_primera: number
  kilos_carnes_populares: number
  kilos_produccion_osea: number
  peso_caliente_total_kg: number
  calculado_at: string
}

export type Recuperacion = {
  id: string
  lote_id: string
  concepto: string
  valor: number
}

export type CanalRes = {
  id: string
  lote_id: string
  numero_canal: number
  peso_caliente_kg: number
  peso_frio_kg: number
  merma_refrigeracion_kg: number
}

// ============================================================
// QUERIES
// ============================================================

export async function getLotes() {
  const { data, error } = await supabase
    .from('lotes')
    .select(`
      *,
      proveedores(id, nombre),
      tipos_animal(id, codigo, nombre),
      rentabilidad(*)
    `)
    .order('fecha_compra', { ascending: false })

  if (error) throw error
  return data as Lote[]
}

export async function getLoteById(id: string) {
  const { data, error } = await supabase
    .from('lotes')
    .select(`
      *,
      proveedores(id, nombre, nit, telefono),
      tipos_animal(id, codigo, nombre),
      rentabilidad(*),
      canales_res(*),
      desposte(*, cortes(*, categorias_corte(*))),
      recuperaciones(*)
    `)
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export async function crearLote(lote: {
  numero_lote: string
  fecha_compra: string
  proveedor_id: string
  tipo_animal_id: string
  cantidad_reses: number
  peso_en_pie_kg: number
  precio_kg_pie: number
  observaciones?: string
}) {
  const { data, error } = await supabase
    .from('lotes')
    .insert(lote)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getDespostePorLote(loteId: string) {
  const { data, error } = await supabase
    .from('desposte')
    .select(`*, cortes(*, categorias_corte(*))`)
    .eq('lote_id', loteId)

  if (error) throw error
  return data as Desposte[]
}

export async function upsertDesposte(item: {
  lote_id: string
  corte_id: string
  kilos_obtenidos: number
  precio_kg_venta: number
  merma_desposte_kg?: number
}) {
  const { data, error } = await supabase
    .from('desposte')
    .upsert(item, { onConflict: 'lote_id,corte_id' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getCortes() {
  const { data, error } = await supabase
    .from('cortes')
    .select(`*, categorias_corte(*)`)
    .eq('activo', true)
    .order('nombre')

  if (error) throw error
  return data as Corte[]
}

export async function actualizarPrecioCorte(corteId: string, precio: number) {
  const { data, error } = await supabase
    .from('cortes')
    .update({ precio_referencia: precio })
    .eq('id', corteId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function getProveedores() {
  const { data, error } = await supabase
    .from('proveedores')
    .select('*')
    .eq('activo', true)
    .order('nombre')

  if (error) throw error
  return data as Proveedor[]
}

export async function getTiposAnimal() {
  const { data, error } = await supabase
    .from('tipos_animal')
    .select('*')
    .order('nombre')

  if (error) throw error
  return data as TipoAnimal[]
}

export async function getRecuperaciones(loteId: string) {
  const { data, error } = await supabase
    .from('recuperaciones')
    .select('*')
    .eq('lote_id', loteId)

  if (error) throw error
  return data as Recuperacion[]
}

export async function upsertRentabilidad(rent: Omit<Rentabilidad, 'id' | 'calculado_at'>) {
  const { data, error } = await supabase
    .from('rentabilidad')
    .upsert({ ...rent, calculado_at: new Date().toISOString() }, { onConflict: 'lote_id' })
    .select()
    .single()

  if (error) throw error
  return data as Rentabilidad
}

export async function getCanalesPorLote(loteId: string) {
  const { data, error } = await supabase
    .from('canales_res')
    .select('*')
    .eq('lote_id', loteId)
    .order('numero_canal')

  if (error) throw error
  return data as CanalRes[]
}

export async function upsertCanal(canal: {
  lote_id: string
  numero_canal: number
  peso_caliente_kg: number
  peso_frio_kg: number
}) {
  const { data, error } = await supabase
    .from('canales_res')
    .upsert(canal, { onConflict: 'lote_id,numero_canal' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function finalizarLote(loteId: string) {
  const { data, error } = await supabase
    .from('lotes')
    .update({ estado: 'finalizado' })
    .eq('id', loteId)
    .select()
    .single()

  if (error) throw error
  return data
}
