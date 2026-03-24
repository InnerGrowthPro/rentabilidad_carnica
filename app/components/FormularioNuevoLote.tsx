'use client'

import { useState, useEffect } from 'react'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import { getProveedores, getTiposAnimal, crearLote, Proveedor, TipoAnimal } from '../lib/supabase'
import { formatCOP } from '../lib/calculos'

interface Props {
  onBack: () => void
}

export default function FormularioNuevoLote({ onBack }: Props) {
  const [proveedores, setProveedores] = useState<Proveedor[]>([])
  const [tiposAnimal, setTiposAnimal] = useState<TipoAnimal[]>([])
  const [loading, setLoading] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [exito, setExito] = useState(false)
  const [error, setError] = useState('')

  const hoy = new Date().toISOString().split('T')[0]

  const [form, setForm] = useState({
    numero_lote: '',
    fecha_compra: hoy,
    proveedor_id: '',
    tipo_animal_id: '',
    cantidad_reses: '',
    peso_en_pie_kg: '',
    precio_kg_pie: '',
    observaciones: '',
  })

  useEffect(() => {
    setLoading(true)
    Promise.all([getProveedores(), getTiposAnimal()])
      .then(([provs, tipos]) => {
        setProveedores(provs)
        setTiposAnimal(tipos)
        // Generar número de lote automático
        const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '')
        const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
        setForm((f) => ({ ...f, numero_lote: `LOT-${fecha}-${rand}` }))
      })
      .catch(() => setError('Error cargando datos'))
      .finally(() => setLoading(false))
  }, [])

  const costoEstimado =
    parseFloat(form.peso_en_pie_kg) > 0 && parseFloat(form.precio_kg_pie) > 0
      ? parseFloat(form.peso_en_pie_kg) * parseFloat(form.precio_kg_pie)
      : 0

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!form.proveedor_id || !form.tipo_animal_id) {
      setError('Selecciona proveedor y tipo de animal')
      return
    }

    setGuardando(true)
    try {
      await crearLote({
        numero_lote: form.numero_lote,
        fecha_compra: form.fecha_compra,
        proveedor_id: form.proveedor_id,
        tipo_animal_id: form.tipo_animal_id,
        cantidad_reses: parseInt(form.cantidad_reses),
        peso_en_pie_kg: parseFloat(form.peso_en_pie_kg),
        precio_kg_pie: parseFloat(form.precio_kg_pie),
        observaciones: form.observaciones || undefined,
      })
      setExito(true)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error desconocido'
      setError(msg)
    } finally {
      setGuardando(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    )
  }

  if (exito) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Save className="w-8 h-8 text-green-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">Lote registrado exitosamente</h2>
        <p className="text-gray-500 mb-6">
          El lote <span className="font-mono font-semibold">{form.numero_lote}</span> fue creado.
          Ahora puedes registrar el desposte.
        </p>
        <div className="flex gap-3 justify-center">
          <button onClick={onBack} className="btn-secondary">
            Volver al inicio
          </button>
          <button
            onClick={() => {
              setExito(false)
              setForm((f) => ({
                ...f,
                numero_lote: '',
                cantidad_reses: '',
                peso_en_pie_kg: '',
                precio_kg_pie: '',
                observaciones: '',
              }))
            }}
            className="btn-primary"
          >
            Registrar otro lote
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1 text-gray-500 hover:text-gray-700 text-sm mb-6">
        <ArrowLeft className="w-4 h-4" /> Volver
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Registrar Nuevo Lote</h1>
        <p className="text-gray-500 text-sm mt-1">Datos de la compra de ganado en pie</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identificación */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Identificación del Lote</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Número de Lote *</label>
              <input
                type="text"
                name="numero_lote"
                value={form.numero_lote}
                onChange={handleChange}
                className="input font-mono"
                required
              />
            </div>
            <div>
              <label className="label">Fecha de Compra *</label>
              <input
                type="date"
                name="fecha_compra"
                value={form.fecha_compra}
                onChange={handleChange}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Proveedor *</label>
              <select
                name="proveedor_id"
                value={form.proveedor_id}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">— Seleccionar —</option>
                {proveedores.map((p) => (
                  <option key={p.id} value={p.id}>{p.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Tipo de Animal *</label>
              <select
                name="tipo_animal_id"
                value={form.tipo_animal_id}
                onChange={handleChange}
                className="input"
                required
              >
                <option value="">— Seleccionar —</option>
                {tiposAnimal.map((t) => (
                  <option key={t.id} value={t.id}>{t.nombre} ({t.codigo})</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Datos de compra */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Datos de la Compra</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Cantidad de Reses *</label>
              <input
                type="number"
                name="cantidad_reses"
                value={form.cantidad_reses}
                onChange={handleChange}
                className="input"
                min="1"
                required
              />
            </div>
            <div>
              <label className="label">Peso en Pie Total (kg) *</label>
              <input
                type="number"
                name="peso_en_pie_kg"
                value={form.peso_en_pie_kg}
                onChange={handleChange}
                className="input"
                step="0.001"
                min="0"
                required
              />
            </div>
            <div>
              <label className="label">Precio por kg en pie ($) *</label>
              <input
                type="number"
                name="precio_kg_pie"
                value={form.precio_kg_pie}
                onChange={handleChange}
                className="input"
                step="1"
                min="0"
                required
              />
            </div>
          </div>

          {costoEstimado > 0 && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
              <p className="text-sm text-blue-800">
                <span className="font-medium">Costo total estimado:</span>{' '}
                <span className="text-lg font-bold">{formatCOP(costoEstimado)}</span>
              </p>
            </div>
          )}
        </div>

        {/* Observaciones */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Observaciones</h2>
          <textarea
            name="observaciones"
            value={form.observaciones}
            onChange={handleChange}
            className="input resize-none"
            rows={3}
            placeholder="Notas adicionales sobre el lote (opcional)"
          />
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button type="button" onClick={onBack} className="btn-secondary">
            Cancelar
          </button>
          <button type="submit" disabled={guardando} className="btn-primary flex items-center gap-2">
            {guardando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Guardando...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Guardar Lote
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
