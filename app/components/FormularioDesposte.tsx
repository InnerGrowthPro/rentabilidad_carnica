'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Save, Loader2, CheckCircle } from 'lucide-react'
import {
  getLotes,
  getCortes,
  getDespostePorLote,
  upsertDesposte,
  finalizarLote,
  Lote,
  Corte,
  Desposte,
} from '../lib/supabase'
import { formatCOP } from '../lib/calculos'

interface Props {
  onBack: () => void
}

type DesposteItem = {
  corte_id: string
  kilos_obtenidos: string
  precio_kg_venta: string
  merma_desposte_kg: string
}

export default function FormularioDesposte({ onBack }: Props) {
  const [lotes, setLotes] = useState<Lote[]>([])
  const [cortes, setCortes] = useState<Corte[]>([])
  const [loteSeleccionado, setLoteSeleccionado] = useState<string>('')
  const [items, setItems] = useState<Record<string, DesposteItem>>({})
  const [loading, setLoading] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  useEffect(() => {
    setLoading(true)
    Promise.all([
      getLotes().then((l) => l.filter((x) => x.estado === 'activo')),
      getCortes(),
    ])
      .then(([lotesActivos, cortesAll]) => {
        setLotes(lotesActivos)
        setCortes(cortesAll)
      })
      .catch(() => setError('Error cargando datos'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!loteSeleccionado) return

    // Precargar datos existentes de desposte
    getDespostePorLote(loteSeleccionado).then((rows: Desposte[]) => {
      const mapa: Record<string, DesposteItem> = {}
      rows.forEach((r) => {
        mapa[r.corte_id] = {
          corte_id: r.corte_id,
          kilos_obtenidos: r.kilos_obtenidos.toString(),
          precio_kg_venta: r.precio_kg_venta.toString(),
          merma_desposte_kg: r.merma_desposte_kg.toString(),
        }
      })
      // Inicializar con precio referencia para cortes sin datos
      cortes.forEach((c) => {
        if (!mapa[c.id]) {
          mapa[c.id] = {
            corte_id: c.id,
            kilos_obtenidos: '',
            precio_kg_venta: c.precio_referencia.toString(),
            merma_desposte_kg: '0',
          }
        }
      })
      setItems(mapa)
    })
  }, [loteSeleccionado, cortes])

  const updateItem = (corteId: string, field: keyof DesposteItem, value: string) => {
    setItems((prev) => ({
      ...prev,
      [corteId]: { ...prev[corteId], [field]: value },
    }))
  }

  const ingresoTotal = Object.values(items).reduce((sum, item) => {
    const kilos = parseFloat(item.kilos_obtenidos) || 0
    const precio = parseFloat(item.precio_kg_venta) || 0
    return sum + kilos * precio
  }, 0)

  const handleGuardar = async () => {
    if (!loteSeleccionado) return
    setGuardando(true)
    setError('')

    try {
      const corteConDatos = Object.values(items).filter(
        (item) => parseFloat(item.kilos_obtenidos) > 0
      )

      for (const item of corteConDatos) {
        await upsertDesposte({
          lote_id: loteSeleccionado,
          corte_id: item.corte_id,
          kilos_obtenidos: parseFloat(item.kilos_obtenidos),
          precio_kg_venta: parseFloat(item.precio_kg_venta),
          merma_desposte_kg: parseFloat(item.merma_desposte_kg) || 0,
        })
      }

      setMensaje(`${corteConDatos.length} cortes guardados correctamente`)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error guardando'
      setError(msg)
    } finally {
      setGuardando(false)
    }
  }

  const handleFinalizar = async () => {
    if (!loteSeleccionado) return
    if (!confirm('¿Finalizar este lote? Ya no podrás editar el desposte.')) return

    await handleGuardar()
    await finalizarLote(loteSeleccionado)
    setMensaje('Lote finalizado. Ahora puedes calcular la rentabilidad desde el Dashboard.')
  }

  // Agrupar cortes por categoría
  const categorias = Array.from(new Set(cortes.map((c) => c.categorias_corte?.nombre).filter(Boolean)))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 text-sm mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Registrar Desposte</h1>
        <p className="text-gray-500 text-sm mt-1">Ingresa el peso de cada corte obtenido</p>
      </div>

      {/* Selector de lote */}
      <div className="card mb-6">
        <label className="label">Seleccionar Lote Activo *</label>
        <select
          value={loteSeleccionado}
          onChange={(e) => setLoteSeleccionado(e.target.value)}
          className="input max-w-sm"
        >
          <option value="">— Seleccionar lote —</option>
          {lotes.map((l) => (
            <option key={l.id} value={l.id}>
              {l.numero_lote} · {l.proveedores?.nombre} · {l.fecha_compra}
            </option>
          ))}
        </select>
        {lotes.length === 0 && (
          <p className="text-sm text-orange-600 mt-2">
            No hay lotes activos. Registra un nuevo lote primero.
          </p>
        )}
      </div>

      {loteSeleccionado && (
        <>
          {/* Tabla de cortes por categoría */}
          {categorias.map((cat) => {
            const cortesCategoria = cortes.filter((c) => c.categorias_corte?.nombre === cat)
            return (
              <div key={cat} className="card mb-4">
                <h2 className="font-semibold text-gray-900 mb-3">{cat}</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left py-2 pr-3 text-gray-500 font-medium w-8">#</th>
                        <th className="text-left py-2 pr-3 text-gray-500 font-medium">Corte</th>
                        <th className="text-left py-2 pr-3 text-gray-500 font-medium">Kilos</th>
                        <th className="text-left py-2 pr-3 text-gray-500 font-medium">Precio/kg</th>
                        <th className="text-left py-2 pr-3 text-gray-500 font-medium">Merma kg</th>
                        <th className="text-right py-2 text-gray-500 font-medium">Ingreso</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cortesCategoria.map((corte) => {
                        const item = items[corte.id]
                        if (!item) return null
                        const kilos = parseFloat(item.kilos_obtenidos) || 0
                        const precio = parseFloat(item.precio_kg_venta) || 0
                        const ingreso = kilos * precio
                        return (
                          <tr key={corte.id} className="border-b border-gray-50 hover:bg-gray-50">
                            <td className="py-2 pr-3">
                              <span className="text-xs font-mono text-gray-400">{corte.codigo}</span>
                            </td>
                            <td className="py-2 pr-3 font-medium text-gray-800">{corte.nombre}</td>
                            <td className="py-2 pr-3">
                              <input
                                type="number"
                                value={item.kilos_obtenidos}
                                onChange={(e) => updateItem(corte.id, 'kilos_obtenidos', e.target.value)}
                                className="w-24 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                                step="0.001"
                                min="0"
                                placeholder="0.000"
                              />
                            </td>
                            <td className="py-2 pr-3">
                              <input
                                type="number"
                                value={item.precio_kg_venta}
                                onChange={(e) => updateItem(corte.id, 'precio_kg_venta', e.target.value)}
                                className="w-28 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                                step="100"
                                min="0"
                                disabled={corte.codigo === 'HBC'}
                              />
                            </td>
                            <td className="py-2 pr-3">
                              <input
                                type="number"
                                value={item.merma_desposte_kg}
                                onChange={(e) => updateItem(corte.id, 'merma_desposte_kg', e.target.value)}
                                className="w-24 border border-gray-200 rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-blue-400"
                                step="0.001"
                              />
                            </td>
                            <td className="py-2 text-right font-medium text-gray-700">
                              {ingreso > 0 ? formatCOP(ingreso) : '—'}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )
          })}

          {/* Totales y acciones */}
          <div className="card bg-gray-50 border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm text-gray-500">Ingreso bruto estimado</p>
                <p className="text-2xl font-bold text-gray-900">{formatCOP(ingresoTotal)}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleGuardar}
                  disabled={guardando}
                  className="btn-secondary flex items-center gap-2"
                >
                  {guardando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Guardar borrador
                </button>
                <button
                  onClick={handleFinalizar}
                  disabled={guardando}
                  className="btn-primary flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Finalizar desposte
                </button>
              </div>
            </div>

            {mensaje && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
                {mensaje}
              </div>
            )}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
