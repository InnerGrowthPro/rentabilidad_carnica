'use client'

import { useState, useEffect } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts'
import { ArrowLeft, Loader2 } from 'lucide-react'
import { getLotes, Lote } from '../lib/supabase'
import { formatCOP, formatPct } from '../lib/calculos'

interface Props {
  onBack: () => void
}

type ResumenProveedor = {
  id: string
  nombre: string
  totalLotes: number
  utilidadTotal: number
  utilidadPromedio: number
  rentabilidadProm: number
  ingresoTotal: number
  costoTotal: number
}

export default function AnalisisPorProveedor({ onBack }: Props) {
  const [lotes, setLotes] = useState<Lote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')
  const [proveedorSeleccionado, setProveedorSeleccionado] = useState<string>('')

  useEffect(() => {
    getLotes()
      .then(setLotes)
      .catch(() => setError('Error cargando datos'))
      .finally(() => setLoading(false))
  }, [])

  // Filtrar por rango de fechas
  const lotesFiltrados = lotes.filter((l) => {
    if (fechaDesde && l.fecha_compra < fechaDesde) return false
    if (fechaHasta && l.fecha_compra > fechaHasta) return false
    return true
  })

  // Agrupar por proveedor
  const proveedores = lotesFiltrados.reduce<Record<string, ResumenProveedor>>((acc, lote) => {
    if (!lote.rentabilidad) return acc
    const pid = lote.proveedor_id
    const pnom = lote.proveedores?.nombre ?? 'Desconocido'
    if (!acc[pid]) {
      acc[pid] = {
        id: pid,
        nombre: pnom,
        totalLotes: 0,
        utilidadTotal: 0,
        utilidadPromedio: 0,
        rentabilidadProm: 0,
        ingresoTotal: 0,
        costoTotal: 0,
      }
    }
    acc[pid].totalLotes++
    acc[pid].utilidadTotal += lote.rentabilidad.utilidad_neta
    acc[pid].ingresoTotal += lote.rentabilidad.ingreso_bruto
    acc[pid].costoTotal += lote.rentabilidad.costo_total_compra
    return acc
  }, {})

  const resumenProveedores = Object.values(proveedores).map((p) => ({
    ...p,
    utilidadPromedio: p.totalLotes > 0 ? p.utilidadTotal / p.totalLotes : 0,
    rentabilidadProm:
      p.ingresoTotal > 0 ? (p.utilidadTotal / p.ingresoTotal) * 100 : 0,
  }))

  // Datos de tendencia para proveedor seleccionado
  const tendencia = lotesFiltrados
    .filter((l) => l.rentabilidad && (!proveedorSeleccionado || l.proveedor_id === proveedorSeleccionado))
    .sort((a, b) => (a.fecha_compra > b.fecha_compra ? 1 : -1))
    .map((l) => ({
      fecha: l.fecha_compra,
      rentabilidad: parseFloat((l.rentabilidad?.rentabilidad_pct ?? 0).toFixed(2)),
      utilidad: Math.round((l.rentabilidad?.utilidad_neta ?? 0) / 1000),
      lote: l.numero_lote,
    }))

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

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Análisis por Proveedor</h1>
        <p className="text-gray-500 text-sm mt-1">
          Rentabilidad histórica y comparativa por proveedor de ganado
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Filtros */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="label">Desde</label>
            <input
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
              className="input w-40"
            />
          </div>
          <div>
            <label className="label">Hasta</label>
            <input
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
              className="input w-40"
            />
          </div>
          <button
            onClick={() => { setFechaDesde(''); setFechaHasta('') }}
            className="btn-secondary text-sm"
          >
            Limpiar filtros
          </button>
        </div>
      </div>

      {/* Tabla resumen por proveedor */}
      <div className="card mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Resumen por Proveedor</h2>
        {resumenProveedores.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">
            No hay datos de rentabilidad. Calcula la rentabilidad de los lotes desde el Dashboard.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 text-gray-500 font-medium">Proveedor</th>
                  <th className="text-right py-2 pr-4 text-gray-500 font-medium">Lotes</th>
                  <th className="text-right py-2 pr-4 text-gray-500 font-medium">Ingreso Total</th>
                  <th className="text-right py-2 pr-4 text-gray-500 font-medium">Utilidad Total</th>
                  <th className="text-right py-2 pr-4 text-gray-500 font-medium">Utilidad Prom.</th>
                  <th className="text-right py-2 text-gray-500 font-medium">Rent. %</th>
                </tr>
              </thead>
              <tbody>
                {resumenProveedores
                  .sort((a, b) => b.rentabilidadProm - a.rentabilidadProm)
                  .map((p) => (
                    <tr
                      key={p.id}
                      className={`border-b border-gray-50 hover:bg-gray-50 cursor-pointer ${
                        proveedorSeleccionado === p.id ? 'bg-blue-50' : ''
                      }`}
                      onClick={() =>
                        setProveedorSeleccionado(p.id === proveedorSeleccionado ? '' : p.id)
                      }
                    >
                      <td className="py-2 pr-4 font-medium text-gray-900">{p.nombre}</td>
                      <td className="py-2 pr-4 text-right text-gray-600">{p.totalLotes}</td>
                      <td className="py-2 pr-4 text-right text-gray-700">{formatCOP(p.ingresoTotal)}</td>
                      <td className={`py-2 pr-4 text-right font-medium ${
                        p.utilidadTotal >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCOP(p.utilidadTotal)}
                      </td>
                      <td className={`py-2 pr-4 text-right ${
                        p.utilidadPromedio >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCOP(p.utilidadPromedio)}
                      </td>
                      <td className={`py-2 text-right font-bold ${
                        p.rentabilidadProm >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatPct(p.rentabilidadProm)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Gráfico de tendencia */}
      {tendencia.length > 1 && (
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-1">
            Rentabilidad en el Tiempo
            {proveedorSeleccionado && (
              <span className="text-blue-600 ml-2">
                · {resumenProveedores.find((p) => p.id === proveedorSeleccionado)?.nombre}
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-400 mb-4">
            {proveedorSeleccionado
              ? 'Filtrando por proveedor seleccionado'
              : 'Haz clic en un proveedor para filtrar'}
          </p>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={tendencia}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="fecha" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} unit="%" />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} unit="k" />
              <Tooltip
                formatter={(v: number, name: string) =>
                  name === 'rentabilidad' ? [`${v}%`, 'Rentabilidad'] : [`${v}k COP`, 'Utilidad']
                }
              />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="rentabilidad"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 4 }}
                name="Rentabilidad %"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="utilidad"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 4 }}
                name="Utilidad (miles)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
