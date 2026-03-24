'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Save, Loader2, Check, Edit2 } from 'lucide-react'
import { getCortes, actualizarPrecioCorte, Corte } from '../lib/supabase'
import { formatCOP } from '../lib/calculos'

interface Props {
  onBack: () => void
}

export default function GestorPreciosCortes({ onBack }: Props) {
  const [cortes, setCortes] = useState<Corte[]>([])
  const [precios, setPrecios] = useState<Record<string, string>>({})
  const [editando, setEditando] = useState<Record<string, boolean>>({})
  const [guardando, setGuardando] = useState<Record<string, boolean>>({})
  const [guardados, setGuardados] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getCortes()
      .then((data) => {
        setCortes(data)
        const initialPrecios: Record<string, string> = {}
        data.forEach((c) => {
          initialPrecios[c.id] = c.precio_referencia.toString()
        })
        setPrecios(initialPrecios)
      })
      .catch(() => setError('Error cargando cortes'))
      .finally(() => setLoading(false))
  }, [])

  const iniciarEdicion = (corteId: string) => {
    setEditando((prev) => ({ ...prev, [corteId]: true }))
    setGuardados((prev) => ({ ...prev, [corteId]: false }))
  }

  const cancelarEdicion = (corteId: string, precioOriginal: number) => {
    setPrecios((prev) => ({ ...prev, [corteId]: precioOriginal.toString() }))
    setEditando((prev) => ({ ...prev, [corteId]: false }))
  }

  const guardarPrecio = async (corteId: string) => {
    const nuevo = parseFloat(precios[corteId])
    if (isNaN(nuevo) || nuevo < 0) return

    setGuardando((prev) => ({ ...prev, [corteId]: true }))
    try {
      await actualizarPrecioCorte(corteId, nuevo)
      setCortes((prev) =>
        prev.map((c) => (c.id === corteId ? { ...c, precio_referencia: nuevo } : c))
      )
      setEditando((prev) => ({ ...prev, [corteId]: false }))
      setGuardados((prev) => ({ ...prev, [corteId]: true }))
      setTimeout(() => setGuardados((prev) => ({ ...prev, [corteId]: false })), 2000)
    } catch {
      setError(`Error guardando precio del corte`)
    } finally {
      setGuardando((prev) => ({ ...prev, [corteId]: false }))
    }
  }

  // Agrupar por categoría
  const categorias = Array.from(
    new Set(cortes.map((c) => c.categorias_corte?.nombre).filter(Boolean))
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 text-sm mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Gestionar Precios de Cortes</h1>
        <p className="text-gray-500 text-sm mt-1">
          Actualiza los precios de referencia. Los cambios afectan nuevos despostes.
        </p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card mb-4 bg-amber-50 border-amber-100">
        <p className="text-sm text-amber-800">
          <strong>Nota:</strong> El precio de referencia se usa como valor predeterminado al registrar un
          desposte. Puedes ajustar el precio individualmente en cada desposte. El corte{' '}
          <span className="font-mono">HBC (Hueso Blanco Canilla)</span> siempre tiene precio $0.
        </p>
      </div>

      {categorias.map((cat) => {
        const cortesCategoria = cortes.filter((c) => c.categorias_corte?.nombre === cat)
        return (
          <div key={cat} className="card mb-4">
            <h2 className="font-semibold text-gray-900 mb-4">{cat}</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-3 text-gray-500 font-medium w-16">Código</th>
                  <th className="text-left py-2 pr-3 text-gray-500 font-medium">Nombre</th>
                  <th className="text-right py-2 pr-3 text-gray-500 font-medium">Precio actual</th>
                  <th className="text-center py-2 text-gray-500 font-medium w-36">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cortesCategoria.map((corte) => {
                  const isEditing = editando[corte.id]
                  const isSaving = guardando[corte.id]
                  const isSaved = guardados[corte.id]
                  const esHBC = corte.codigo === 'HBC'

                  return (
                    <tr key={corte.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 pr-3">
                        <span className="font-mono text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                          {corte.codigo}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-gray-800">{corte.nombre}</td>
                      <td className="py-2 pr-3 text-right">
                        {isEditing ? (
                          <input
                            type="number"
                            value={precios[corte.id]}
                            onChange={(e) =>
                              setPrecios((prev) => ({ ...prev, [corte.id]: e.target.value }))
                            }
                            className="w-32 border border-blue-300 rounded px-2 py-1 text-sm text-right focus:outline-none focus:ring-1 focus:ring-blue-400"
                            step="100"
                            min="0"
                            autoFocus
                          />
                        ) : (
                          <span className={`font-medium ${esHBC ? 'text-gray-400' : 'text-gray-800'}`}>
                            {esHBC ? '$0 (no vende)' : formatCOP(corte.precio_referencia)}
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-center">
                        {esHBC ? (
                          <span className="text-xs text-gray-300">—</span>
                        ) : isEditing ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => guardarPrecio(corte.id)}
                              disabled={isSaving}
                              className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 hover:bg-green-200 px-2 py-1 rounded transition-colors disabled:opacity-50"
                            >
                              {isSaving ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Save className="w-3 h-3" />
                              )}
                              Guardar
                            </button>
                            <button
                              onClick={() => cancelarEdicion(corte.id, corte.precio_referencia)}
                              className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1 rounded"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => iniciarEdicion(corte.id)}
                            className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
                              isSaved
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                          >
                            {isSaved ? (
                              <>
                                <Check className="w-3 h-3" /> Guardado
                              </>
                            ) : (
                              <>
                                <Edit2 className="w-3 h-3" /> Editar
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      })}
    </div>
  )
}
