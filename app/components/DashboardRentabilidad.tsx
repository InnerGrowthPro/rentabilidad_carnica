'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { ArrowLeft, TrendingUp, DollarSign, Package, Calculator, Loader2, RefreshCw } from 'lucide-react'
import { getLotes, getLoteById, Lote, Rentabilidad } from '../lib/supabase'
import { calcularRentabilidad, desposteToInput, formatCOP, formatPct, formatKg } from '../lib/calculos'

interface Props {
  onBack: () => void
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']

export default function DashboardRentabilidad({ onBack }: Props) {
  const [lotes, setLotes] = useState<Lote[]>([])
  const [loading, setLoading] = useState(true)
  const [loteSeleccionado, setLoteSeleccionado] = useState<string>('')
  const [detalleLote, setDetalleLote] = useState<Lote | null>(null)
  const [calculando, setCalculando] = useState(false)
  const [error, setError] = useState('')

  const cargarLotes = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getLotes()
      setLotes(data)
    } catch {
      setError('Error cargando lotes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    cargarLotes()
  }, [cargarLotes])

  useEffect(() => {
    if (!loteSeleccionado) {
      setDetalleLote(null)
      return
    }
    getLoteById(loteSeleccionado).then(setDetalleLote).catch(() => setError('Error cargando detalle'))
  }, [loteSeleccionado])

  const calcularLote = async (loteId: string) => {
    setCalculando(true)
    setError('')
    try {
      const loteData = await getLoteById(loteId)
      const desposte = loteData.desposte ?? []
      const recuperaciones = (loteData.recuperaciones ?? []).reduce(
        (s: number, r: { valor: number }) => s + r.valor,
        0
      )

      const canales = loteData.canales_res ?? []
      const pesoCaliente = canales.reduce(
        (s: number, c: { peso_caliente_kg: number }) => s + (c.peso_caliente_kg || 0),
        0
      )

      const input = {
        costoCopra: loteData.costo_total_compra,
        desposte: desposteToInput(desposte),
        recuperaciones,
        pesoCalienteTotal: pesoCaliente,
      }

      const resultado = calcularRentabilidad(loteId, input)

      // Guardar vía API
      await fetch(`/api/rentabilidad/${loteId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resultado),
      })

      await cargarLotes()
      if (loteSeleccionado === loteId) {
        const updated = await getLoteById(loteId)
        setDetalleLote(updated)
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error calculando'
      setError(msg)
    } finally {
      setCalculando(false)
    }
  }

  // KPIs globales
  const lotesConRent = lotes.filter((l) => l.rentabilidad)
  const totalIngresos = lotesConRent.reduce((s, l) => s + (l.rentabilidad?.ingreso_bruto ?? 0), 0)
  const utilidadTotal = lotesConRent.reduce((s, l) => s + (l.rentabilidad?.utilidad_neta ?? 0), 0)
  const rentProm =
    lotesConRent.length > 0
      ? lotesConRent.reduce((s, l) => s + (l.rentabilidad?.rentabilidad_pct ?? 0), 0) /
        lotesConRent.length
      : 0

  // Data para gráfico de barras (rentabilidad por lote)
  const dataBarras = lotes
    .filter((l) => l.rentabilidad)
    .slice(0, 10)
    .map((l) => ({
      name: l.numero_lote,
      rentabilidad: parseFloat((l.rentabilidad?.rentabilidad_pct ?? 0).toFixed(2)),
      utilidad: Math.round((l.rentabilidad?.utilidad_neta ?? 0) / 1000),
    }))

  // Data para pie chart del lote seleccionado
  const rent = detalleLote?.rentabilidad as Rentabilidad | undefined
  const dataPie = rent
    ? [
        { name: 'Carnes Primera', value: rent.kilos_carnes_primera },
        { name: 'Carnes Populares', value: rent.kilos_carnes_populares },
        { name: 'Producción Ósea', value: rent.kilos_produccion_osea },
      ].filter((d) => d.value > 0)
    : []

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div>
      <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 text-sm mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard de Rentabilidad</h1>
          <p className="text-gray-500 text-sm mt-1">{lotes.length} lotes registrados</p>
        </div>
        <button onClick={cargarLotes} className="btn-secondary flex items-center gap-2">
          <RefreshCw className="w-4 h-4" /> Actualizar
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8 text-blue-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Total Lotes</p>
              <p className="text-2xl font-bold text-gray-900">{lotes.length}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <DollarSign className="w-8 h-8 text-green-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Total Ingresos</p>
              <p className="text-xl font-bold text-gray-900">{formatCOP(totalIngresos)}</p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-purple-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Utilidad Total</p>
              <p className={`text-xl font-bold ${utilidadTotal >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCOP(utilidadTotal)}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-8 h-8 text-yellow-500 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Rentabilidad Prom.</p>
              <p className={`text-xl font-bold ${rentProm >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatPct(rentProm)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Gráfico de barras */}
      {dataBarras.length > 0 && (
        <div className="card mb-8">
          <h2 className="font-semibold text-gray-900 mb-4">Rentabilidad % por Lote</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dataBarras}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} unit="%" />
              <Tooltip formatter={(v: number) => [`${v}%`, 'Rentabilidad']} />
              <Bar dataKey="rentabilidad" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Tabla de lotes */}
      <div className="card mb-8">
        <h2 className="font-semibold text-gray-900 mb-4">Todos los Lotes</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 pr-4 text-gray-500 font-medium">Lote</th>
                <th className="text-left py-2 pr-4 text-gray-500 font-medium">Fecha</th>
                <th className="text-left py-2 pr-4 text-gray-500 font-medium">Proveedor</th>
                <th className="text-left py-2 pr-4 text-gray-500 font-medium">Costo</th>
                <th className="text-right py-2 pr-4 text-gray-500 font-medium">Ingreso</th>
                <th className="text-right py-2 pr-4 text-gray-500 font-medium">Utilidad</th>
                <th className="text-right py-2 pr-4 text-gray-500 font-medium">Rent. %</th>
                <th className="text-center py-2 text-gray-500 font-medium">Acción</th>
              </tr>
            </thead>
            <tbody>
              {lotes.map((lote) => {
                const r = lote.rentabilidad
                return (
                  <tr
                    key={lote.id}
                    className={`border-b border-gray-50 hover:bg-gray-50 cursor-pointer ${
                      loteSeleccionado === lote.id ? 'bg-blue-50' : ''
                    }`}
                    onClick={() => setLoteSeleccionado(lote.id === loteSeleccionado ? '' : lote.id)}
                  >
                    <td className="py-2 pr-4 font-mono text-xs text-gray-600">{lote.numero_lote}</td>
                    <td className="py-2 pr-4 text-gray-600">{lote.fecha_compra}</td>
                    <td className="py-2 pr-4 text-gray-800">{lote.proveedores?.nombre}</td>
                    <td className="py-2 pr-4 text-gray-700">{formatCOP(lote.costo_total_compra)}</td>
                    <td className="py-2 pr-4 text-right text-gray-700">
                      {r ? formatCOP(r.ingreso_bruto) : '—'}
                    </td>
                    <td className={`py-2 pr-4 text-right font-medium ${
                      r ? (r.utilidad_neta >= 0 ? 'text-green-600' : 'text-red-600') : 'text-gray-400'
                    }`}>
                      {r ? formatCOP(r.utilidad_neta) : '—'}
                    </td>
                    <td className={`py-2 pr-4 text-right font-bold ${
                      r ? (r.rentabilidad_pct >= 0 ? 'text-green-600' : 'text-red-600') : 'text-gray-400'
                    }`}>
                      {r ? formatPct(r.rentabilidad_pct) : '—'}
                    </td>
                    <td className="py-2 text-center">
                      <button
                        onClick={(e) => { e.stopPropagation(); calcularLote(lote.id) }}
                        disabled={calculando}
                        className="inline-flex items-center gap-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 px-2 py-1 rounded transition-colors disabled:opacity-50"
                      >
                        {calculando ? <Loader2 className="w-3 h-3 animate-spin" /> : <Calculator className="w-3 h-3" />}
                        Calcular
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detalle del lote seleccionado */}
      {detalleLote && rent && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Resumen financiero */}
          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-4">
              Detalle: {detalleLote.numero_lote}
            </h2>
            <dl className="space-y-2.5">
              {[
                { label: 'Ingreso Bruto', value: formatCOP(rent.ingreso_bruto), color: 'text-gray-900' },
                { label: 'Costo de Compra', value: `- ${formatCOP(rent.costo_total_compra)}`, color: 'text-red-600' },
                { label: 'Utilidad Bruta', value: formatCOP(rent.utilidad_bruta), color: rent.utilidad_bruta >= 0 ? 'text-green-600' : 'text-red-600' },
                { label: 'Mermas (valor)', value: `- ${formatCOP(rent.total_mermas_valor)}`, color: 'text-orange-600' },
                { label: 'Gastos PDV (16%)', value: `- ${formatCOP(rent.gasto_operacional_pdv)}`, color: 'text-orange-600' },
                { label: 'Recuperaciones', value: `+ ${formatCOP(rent.total_recuperaciones)}`, color: 'text-green-600' },
              ].map((row) => (
                <div key={row.label} className="flex justify-between text-sm border-b border-gray-50 pb-2">
                  <span className="text-gray-500">{row.label}</span>
                  <span className={`font-medium ${row.color}`}>{row.value}</span>
                </div>
              ))}
              <div className="flex justify-between pt-1">
                <span className="font-bold text-gray-900">Utilidad Neta</span>
                <span className={`text-lg font-bold ${rent.utilidad_neta >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCOP(rent.utilidad_neta)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-gray-900">Rentabilidad %</span>
                <span className={`text-lg font-bold ${rent.rentabilidad_pct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatPct(rent.rentabilidad_pct)}
                </span>
              </div>
            </dl>

            {/* Rendimientos */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Rendimientos</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-blue-600 mb-1">Rendimiento Cárnico</p>
                  <p className="text-lg font-bold text-blue-800">{formatPct(rent.rendimiento_carnico_pct)}</p>
                  <p className="text-xs text-blue-500">{formatKg(rent.kilos_carnes_primera + rent.kilos_carnes_populares)}</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <p className="text-xs text-amber-600 mb-1">Rendimiento Óseo</p>
                  <p className="text-lg font-bold text-amber-800">{formatPct(rent.rendimiento_oseo_pct)}</p>
                  <p className="text-xs text-amber-500">{formatKg(rent.kilos_produccion_osea)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Pie chart distribución */}
          {dataPie.length > 0 && (
            <div className="card">
              <h2 className="font-semibold text-gray-900 mb-4">Distribución de Kilos por Categoría</h2>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={dataPie}
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    dataKey="value"
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    labelLine={false}
                  >
                    {dataPie.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip formatter={(v: number) => [`${v.toFixed(2)} kg`, '']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
