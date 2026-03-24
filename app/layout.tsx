import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Frigorodeo - Rentabilidad Cárnica',
  description: 'Sistema de gestión y análisis de rentabilidad para Frigorodeo',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <div className="min-h-screen flex flex-col">
          <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between h-16">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-lg">F</span>
                  </div>
                  <div>
                    <span className="font-bold text-gray-900 text-lg">Frigorodeo</span>
                    <span className="text-gray-400 text-sm ml-2 hidden sm:inline">
                      · Rentabilidad Cárnica
                    </span>
                  </div>
                </div>
                <nav className="hidden md:flex items-center gap-1">
                  <a
                    href="/"
                    className="text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    Inicio
                  </a>
                  <a
                    href="/?vista=dashboard"
                    className="text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    Dashboard
                  </a>
                  <a
                    href="/?vista=nuevo-lote"
                    className="text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    Nuevo Lote
                  </a>
                  <a
                    href="/?vista=desposte"
                    className="text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    Desposte
                  </a>
                  <a
                    href="/?vista=proveedores"
                    className="text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    Proveedores
                  </a>
                  <a
                    href="/?vista=precios"
                    className="text-sm text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                  >
                    Precios
                  </a>
                </nav>
              </div>
            </div>
          </header>
          <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>
          <footer className="border-t border-gray-200 bg-white mt-auto">
            <div className="max-w-7xl mx-auto px-4 py-4 text-center text-xs text-gray-400">
              Frigorodeo © {new Date().getFullYear()} · Sistema de Rentabilidad Cárnica
            </div>
          </footer>
        </div>
      </body>
    </html>
  )
}
