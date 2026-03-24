import { Desposte, Rentabilidad } from './supabase'

// ============================================================
// CONSTANTES DE NEGOCIO
// ============================================================

export const FACTOR_GASTO_PDV = 0.16 // 16% sobre ingreso bruto

export const MERMAS = {
  DESHIDRATACION_CARNICA: 0.01,   // 1%
  DESHIDRATACION_OSEA: 0.003,     // 0.3%
  MANIPULACION_CARNICA: 0.005,    // 0.5%
  MANIPULACION_OSEA: 0.003,       // 0.3%
  LIMPIEZA_PDV_CARNICA: 0.03,     // 3%
  LIMPIEZA_PDV_OSEA: 0.003,       // 0.3%
}

// ============================================================
// TIPOS DE ENTRADA
// ============================================================

type DetalleDesposte = {
  kilos: number
  precio: number
  categoria: 'Carnes Primera' | 'Carnes Populares' | 'Producción Ósea'
  codigo?: string
}

type InputCalculo = {
  costoCopra: number
  desposte: DetalleDesposte[]
  recuperaciones?: number
  pesoCalienteTotal?: number
}

type ResultadoCalculoMermas = {
  deshidratacion_carnica_kg: number
  deshidratacion_osea_kg: number
  manipulacion_carnica_kg: number
  manipulacion_osea_kg: number
  limpieza_pdv_carnica_kg: number
  limpieza_pdv_osea_kg: number
  total_merma_carnica_kg: number
  total_merma_osea_kg: number
  total_merma_kg: number
}

// ============================================================
// FUNCIONES DE CÁLCULO
// ============================================================

/**
 * Calcula kilos por categoría a partir del desposte
 */
export function calcularKilosPorCategoria(desposte: DetalleDesposte[]) {
  let kilosCarnicos = 0 // Primera + Populares
  let kilosOseos = 0
  let kilosPrimera = 0
  let kilosPopulares = 0

  for (const item of desposte) {
    if (item.categoria === 'Carnes Primera') {
      kilosCarnicos += item.kilos
      kilosPrimera += item.kilos
    } else if (item.categoria === 'Carnes Populares') {
      kilosCarnicos += item.kilos
      kilosPopulares += item.kilos
    } else if (item.categoria === 'Producción Ósea') {
      kilosOseos += item.kilos
    }
  }

  return { kilosCarnicos, kilosOseos, kilosPrimera, kilosPopulares }
}

/**
 * Calcula mermas operacionales según reglas de negocio
 */
export function calcularMermas(kilosCarnicos: number, kilosOseos: number): ResultadoCalculoMermas {
  const deshidratacion_carnica_kg = kilosCarnicos * MERMAS.DESHIDRATACION_CARNICA
  const deshidratacion_osea_kg = kilosOseos * MERMAS.DESHIDRATACION_OSEA
  const manipulacion_carnica_kg = kilosCarnicos * MERMAS.MANIPULACION_CARNICA
  const manipulacion_osea_kg = kilosOseos * MERMAS.MANIPULACION_OSEA
  const limpieza_pdv_carnica_kg = kilosCarnicos * MERMAS.LIMPIEZA_PDV_CARNICA
  const limpieza_pdv_osea_kg = kilosOseos * MERMAS.LIMPIEZA_PDV_OSEA

  const total_merma_carnica_kg =
    deshidratacion_carnica_kg + manipulacion_carnica_kg + limpieza_pdv_carnica_kg
  const total_merma_osea_kg =
    deshidratacion_osea_kg + manipulacion_osea_kg + limpieza_pdv_osea_kg
  const total_merma_kg = total_merma_carnica_kg + total_merma_osea_kg

  return {
    deshidratacion_carnica_kg,
    deshidratacion_osea_kg,
    manipulacion_carnica_kg,
    manipulacion_osea_kg,
    limpieza_pdv_carnica_kg,
    limpieza_pdv_osea_kg,
    total_merma_carnica_kg,
    total_merma_osea_kg,
    total_merma_kg,
  }
}

/**
 * Calcula el valor monetario de las mermas
 * Se estima usando el precio promedio ponderado del desposte
 */
export function calcularValorMermas(
  mermasKg: ResultadoCalculoMermas,
  desposte: DetalleDesposte[]
): number {
  const carnicos = desposte.filter(
    (d) => d.categoria === 'Carnes Primera' || d.categoria === 'Carnes Populares'
  )
  const oseos = desposte.filter((d) => d.categoria === 'Producción Ósea')

  const precioPromCarnico =
    carnicos.length > 0
      ? carnicos.reduce((s, d) => s + d.precio * d.kilos, 0) /
        carnicos.reduce((s, d) => s + d.kilos, 0)
      : 0

  const precioPromOseo =
    oseos.length > 0
      ? oseos.reduce((s, d) => s + d.precio * d.kilos, 0) /
        oseos.reduce((s, d) => s + d.kilos, 0)
      : 0

  return (
    mermasKg.total_merma_carnica_kg * precioPromCarnico +
    mermasKg.total_merma_osea_kg * precioPromOseo
  )
}

/**
 * Función principal: calcula rentabilidad completa de un lote
 */
export function calcularRentabilidad(
  loteId: string,
  input: InputCalculo
): Omit<Rentabilidad, 'id' | 'calculado_at'> {
  const { costoCopra, desposte, recuperaciones = 0, pesoCalienteTotal = 0 } = input

  // Filtrar corte Hueso Blanco Canilla (precio $0, no aporta ingreso)
  const desposteFiltrado = desposte.filter((d) => d.codigo !== 'HBC')

  // Ingreso bruto = suma(kilos × precio) de todos los cortes
  const ingreso_bruto = desposteFiltrado.reduce((sum, d) => sum + d.kilos * d.precio, 0)

  // Kilos por categoría
  const { kilosCarnicos, kilosOseos, kilosPrimera, kilosPopulares } =
    calcularKilosPorCategoria(desposteFiltrado)

  // Mermas operacionales (en kg)
  const mermasKg = calcularMermas(kilosCarnicos, kilosOseos)

  // Valor monetario de las mermas
  const total_mermas_valor = calcularValorMermas(mermasKg, desposteFiltrado)

  // Gasto operacional PDV (16% sobre ingreso bruto)
  const gasto_operacional_pdv = ingreso_bruto * FACTOR_GASTO_PDV

  // Utilidades
  const utilidad_bruta = ingreso_bruto - costoCopra
  const utilidad_neta =
    ingreso_bruto - costoCopra - total_mermas_valor - gasto_operacional_pdv + recuperaciones

  // Rentabilidad %
  const rentabilidad_pct = ingreso_bruto > 0 ? (utilidad_neta / ingreso_bruto) * 100 : 0

  // Rendimientos
  const rendimiento_carnico_pct =
    pesoCalienteTotal > 0 ? (kilosCarnicos / pesoCalienteTotal) * 100 : 0
  const rendimiento_oseo_pct =
    pesoCalienteTotal > 0 ? (kilosOseos / pesoCalienteTotal) * 100 : 0

  return {
    lote_id: loteId,
    ingreso_bruto,
    costo_total_compra: costoCopra,
    utilidad_bruta,
    total_mermas_valor,
    gasto_operacional_pdv,
    total_recuperaciones: recuperaciones,
    utilidad_neta,
    rentabilidad_pct,
    rendimiento_carnico_pct,
    rendimiento_oseo_pct,
    kilos_carnes_primera: kilosPrimera,
    kilos_carnes_populares: kilosPopulares,
    kilos_produccion_osea: kilosOseos,
    peso_caliente_total_kg: pesoCalienteTotal,
  }
}

/**
 * Convierte registros de desposte de Supabase al formato para calcularRentabilidad
 */
export function desposteToInput(desposteRows: Desposte[]): DetalleDesposte[] {
  return desposteRows.map((row) => ({
    kilos: row.kilos_obtenidos,
    precio: row.precio_kg_venta,
    categoria: (row.cortes?.categorias_corte?.nombre ?? 'Carnes Populares') as DetalleDesposte['categoria'],
    codigo: row.cortes?.codigo,
  }))
}

// ============================================================
// HELPERS DE FORMATO
// ============================================================

export function formatCOP(value: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatKg(value: number): string {
  return `${value.toFixed(2)} kg`
}

export function formatPct(value: number): string {
  return `${value.toFixed(2)}%`
}
