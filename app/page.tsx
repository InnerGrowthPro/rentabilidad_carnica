'use client'

import { useState } from 'react'
import {
  LayoutDashboard,
  PlusCircle,
  Scissors,
  BarChart2,
  Users,
  Tag,
  ChevronRight,
} from 'lucide-react'
import DashboardRentabilidad from './components/DashboardRentabilidad'
import FormularioNuevoLote from './components/FormularioNuevoLote'
import FormularioDesposte from './components/FormularioDesposte'
import AnalisisPorProveedor from './components/AnalisisPorProveedor'
import GestorPreciosCortes from './components/GestorPreciosCortes'

type Vista =
  | 'home'
  | 'dashboard'
  | 'nuevo-lote'
  | 'desposte'
  | 'proveedores'
  | 'precios'

const MENU = [
  {
    id: 'dashboard' as Vista,
    label: 'Dashboard',
    desc: 'KPIs generales, tabla de lotes y análisis de rentabilidad',
    icon: LayoutDashboard,
    color: 'bg-blue-500',
  },
  {
    id: 'nuevo-lote' as Vista,
    label: 'Registrar Lote',
    desc: 'Registrar una nueva compra de ganado en pie',
    icon: PlusCircle,
    color: 'bg-green-500',
  },
  {
    id: 'desposte' as Vista,
    label: 'Registrar Desposte',
    desc: 'Ingresar pesaje de cortes para un lote activo',
    icon: Scissors,
    color: 'bg-orange-500',
  },
  {
    id: 'proveedores' as Vista,
    label: 'Análisis por Proveedor',
    desc: 'Rentabilidad histórica y comparativa por proveedor',
    icon: Users,
    color: 'bg-purple-500',
  },
  {
    id: 'precios' as Vista,
    label: 'Gestionar Precios',
    desc: 'Actualizar precios de venta por corte',
    icon: Tag,
    color: 'bg-yellow-500',
  },
]

export default function Home() {
  const [vista, setVista] = useState<Vista>('home')

  if (vista === 'dashboard') return <DashboardRentabilidad onBack={() => setVista('home')} />
  if (vista === 'nuevo-lote') return <FormularioNuevoLote onBack={() => setVista('home')} />
  if (vista === 'desposte') return <FormularioDesposte onBack={() => setVista('home')} />
  if (vista === 'proveedores') return <AnalisisPorProveedor onBack={() => setVista('home')} />
  if (vista === 'precios') return <GestorPreciosCortes onBack={() => setVista('home')} />

  // Home
  return (
    <div>
      {/* Hero */}
      <div className="mb-10">
        <h1 className="text-3xl font-bold text-gray-900">
          Sistema de Rentabilidad Cárnica
        </h1>
        <p className="text-gray-500 mt-2">
          Gestiona lotes, registra desposte y analiza la rentabilidad real de cada res.
        </p>
      </div>

      {/* Menu Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MENU.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              onClick={() => setVista(item.id)}
              className="card text-left hover:shadow-md hover:border-blue-200 transition-all group"
            >
              <div className="flex items-start gap-4">
                <div
                  className={`${item.color} w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0`}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {item.label}
                  </h2>
                  <p className="text-sm text-gray-500 mt-0.5 line-clamp-2">{item.desc}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-blue-400 transition-colors flex-shrink-0 mt-1" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Quick links */}
      <div className="mt-8 card bg-blue-50 border-blue-100">
        <h3 className="font-semibold text-blue-900 mb-3">Flujo de trabajo típico</h3>
        <ol className="space-y-1.5 text-sm text-blue-800">
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
            Registrar el lote con datos de compra (peso en pie, precio/kg, proveedor)
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
            Ingresar peso caliente y frío de cada canal
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
            Registrar kilos obtenidos por corte en el desposte
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">4</span>
            Calcular rentabilidad desde el Dashboard
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">5</span>
            Analizar resultados por proveedor y optimizar compras futuras
          </li>
        </ol>
      </div>
    </div>
  )
}
