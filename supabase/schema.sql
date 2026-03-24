-- ============================================================
-- SCHEMA: Sistema de Rentabilidad Cárnica - Frigorodeo
-- ============================================================

-- Proveedores de ganado
CREATE TABLE IF NOT EXISTS proveedores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  nit TEXT,
  telefono TEXT,
  activo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tipos de animal: N=Novillo, V=Vaca, NV=Novilla
CREATE TABLE IF NOT EXISTS tipos_animal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT UNIQUE NOT NULL,  -- N, V, NV
  nombre TEXT NOT NULL
);

-- Categorías de corte
CREATE TABLE IF NOT EXISTS categorias_corte (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT UNIQUE NOT NULL  -- Carnes Primera, Carnes Populares, Producción Ósea
);

-- Cortes individuales
CREATE TABLE IF NOT EXISTS cortes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo TEXT UNIQUE NOT NULL,
  nombre TEXT NOT NULL,
  categoria_id UUID REFERENCES categorias_corte(id),
  precio_referencia NUMERIC(10,2) DEFAULT 0,
  activo BOOLEAN DEFAULT TRUE
);

-- Lotes de compra de ganado
CREATE TABLE IF NOT EXISTS lotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  numero_lote TEXT UNIQUE NOT NULL,
  fecha_compra DATE NOT NULL,
  proveedor_id UUID REFERENCES proveedores(id),
  tipo_animal_id UUID REFERENCES tipos_animal(id),
  cantidad_reses INTEGER NOT NULL,
  peso_en_pie_kg NUMERIC(10,2) NOT NULL,
  precio_kg_pie NUMERIC(10,2) NOT NULL,
  costo_total_compra NUMERIC(12,2) GENERATED ALWAYS AS (peso_en_pie_kg * precio_kg_pie) STORED,
  estado TEXT DEFAULT 'activo' CHECK (estado IN ('activo', 'finalizado')),
  observaciones TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Canales (media res) individuales por lote
CREATE TABLE IF NOT EXISTS canales_res (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE,
  numero_canal INTEGER NOT NULL,
  peso_caliente_kg NUMERIC(8,3),
  peso_frio_kg NUMERIC(8,3),
  merma_refrigeracion_kg NUMERIC(8,3) GENERATED ALWAYS AS (
    CASE WHEN peso_caliente_kg IS NOT NULL AND peso_frio_kg IS NOT NULL
    THEN peso_caliente_kg - peso_frio_kg ELSE NULL END
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Desposte: peso de cada corte en un lote
CREATE TABLE IF NOT EXISTS desposte (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE,
  corte_id UUID REFERENCES cortes(id),
  kilos_obtenidos NUMERIC(10,3) NOT NULL,
  precio_kg_venta NUMERIC(10,2) NOT NULL,
  merma_desposte_kg NUMERIC(10,3) DEFAULT 0,
  ingreso_bruto NUMERIC(12,2) GENERATED ALWAYS AS (kilos_obtenidos * precio_kg_venta) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(lote_id, corte_id)
);

-- Mermas operacionales calculadas
CREATE TABLE IF NOT EXISTS mermas_operacionales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE UNIQUE,
  deshidratacion_carnica_kg NUMERIC(10,3) DEFAULT 0,
  deshidratacion_osea_kg NUMERIC(10,3) DEFAULT 0,
  manipulacion_carnica_kg NUMERIC(10,3) DEFAULT 0,
  manipulacion_osea_kg NUMERIC(10,3) DEFAULT 0,
  limpieza_pdv_carnica_kg NUMERIC(10,3) DEFAULT 0,
  limpieza_pdv_osea_kg NUMERIC(10,3) DEFAULT 0,
  total_merma_carnica_kg NUMERIC(10,3) DEFAULT 0,
  total_merma_osea_kg NUMERIC(10,3) DEFAULT 0,
  total_merma_kg NUMERIC(10,3) DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Gastos del punto de venta
CREATE TABLE IF NOT EXISTS gastos_pdv (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE,
  concepto TEXT NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  porcentaje_sobre_ingreso NUMERIC(5,2),  -- si aplica %
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Recuperaciones (subproductos vendidos)
CREATE TABLE IF NOT EXISTS recuperaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE,
  concepto TEXT NOT NULL,  -- Cuero, Sebo, Vísceras, etc.
  valor NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de rentabilidad final por lote
CREATE TABLE IF NOT EXISTS rentabilidad (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE UNIQUE,
  ingreso_bruto NUMERIC(12,2) DEFAULT 0,
  costo_total_compra NUMERIC(12,2) DEFAULT 0,
  utilidad_bruta NUMERIC(12,2) DEFAULT 0,
  total_mermas_valor NUMERIC(12,2) DEFAULT 0,
  gasto_operacional_pdv NUMERIC(12,2) DEFAULT 0,
  total_recuperaciones NUMERIC(12,2) DEFAULT 0,
  utilidad_neta NUMERIC(12,2) DEFAULT 0,
  rentabilidad_pct NUMERIC(8,4) DEFAULT 0,
  rendimiento_carnico_pct NUMERIC(8,4) DEFAULT 0,
  rendimiento_oseo_pct NUMERIC(8,4) DEFAULT 0,
  kilos_carnes_primera NUMERIC(10,3) DEFAULT 0,
  kilos_carnes_populares NUMERIC(10,3) DEFAULT 0,
  kilos_produccion_osea NUMERIC(10,3) DEFAULT 0,
  peso_caliente_total_kg NUMERIC(10,3) DEFAULT 0,
  calculado_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- DATOS INICIALES
-- ============================================================

INSERT INTO tipos_animal (codigo, nombre) VALUES
  ('N', 'Novillo'),
  ('V', 'Vaca'),
  ('NV', 'Novilla')
ON CONFLICT (codigo) DO NOTHING;

INSERT INTO categorias_corte (nombre) VALUES
  ('Carnes Primera'),
  ('Carnes Populares'),
  ('Producción Ósea')
ON CONFLICT (nombre) DO NOTHING;

-- Cortes de Carnes Primera
INSERT INTO cortes (codigo, nombre, categoria_id, precio_referencia)
SELECT c.codigo, c.nombre, cat.id, c.precio
FROM (VALUES
  ('LF',  'Lomo Fino',        'Carnes Primera', 55000),
  ('LA',  'Lomo Ancho',       'Carnes Primera', 48000),
  ('BIF', 'Bife de Chorizo',  'Carnes Primera', 45000),
  ('PUL', 'Pulpa',            'Carnes Primera', 40000),
  ('CAD', 'Cadera',           'Carnes Primera', 38000),
  ('GAT', 'Gato',             'Carnes Primera', 35000),
  ('BOL', 'Bola',             'Carnes Primera', 36000),
  ('MUR', 'Murillo',          'Carnes Primera', 34000)
) AS c(codigo, nombre, cat_nombre, precio)
JOIN categorias_corte cat ON cat.nombre = c.cat_nombre
ON CONFLICT (codigo) DO NOTHING;

-- Cortes de Carnes Populares
INSERT INTO cortes (codigo, nombre, categoria_id, precio_referencia)
SELECT c.codigo, c.nombre, cat.id, c.precio
FROM (VALUES
  ('PCH',  'Pecho',          'Carnes Populares', 22000),
  ('MOR',  'Morrillo',       'Carnes Populares', 24000),
  ('PAL',  'Paleta',         'Carnes Populares', 21000),
  ('SOB',  'Sobrebarriga',   'Carnes Populares', 23000),
  ('CAP',  'Capón',          'Carnes Populares', 20000),
  ('GUL',  'Guluche',        'Carnes Populares', 18000),
  ('COL',  'Cola de res',    'Carnes Populares', 28000),
  ('COR',  'Cogote',         'Carnes Populares', 16000),
  ('TBO',  'Tapa de bola',   'Carnes Populares', 25000)
) AS c(codigo, nombre, cat_nombre, precio)
JOIN categorias_corte cat ON cat.nombre = c.cat_nombre
ON CONFLICT (codigo) DO NOTHING;

-- Cortes de Producción Ósea
INSERT INTO cortes (codigo, nombre, categoria_id, precio_referencia)
SELECT c.codigo, c.nombre, cat.id, c.precio
FROM (VALUES
  ('HBR',  'Hueso Rodeo',          'Producción Ósea', 5000),
  ('HBC',  'Hueso Blanco Canilla',  'Producción Ósea', 0),
  ('CSM',  'Costilla con Carne',    'Producción Ósea', 18000),
  ('CSL',  'Costilla Limpia',       'Producción Ósea', 8000),
  ('RES',  'Res (recorte)',         'Producción Ósea', 12000),
  ('GRA',  'Grasa',                 'Producción Ósea', 2000),
  ('RIN',  'Riñon',                 'Producción Ósea', 6000),
  ('HIB',  'Higado y Bazo',         'Producción Ósea', 5000)
) AS c(codigo, nombre, cat_nombre, precio)
JOIN categorias_corte cat ON cat.nombre = c.cat_nombre
ON CONFLICT (codigo) DO NOTHING;

-- Proveedor de ejemplo
INSERT INTO proveedores (nombre, nit, telefono) VALUES
  ('Ganadería El Progreso', '800.123.456-7', '3101234567'),
  ('Hacienda La Esperanza',  '900.456.789-0', '3209876543')
ON CONFLICT DO NOTHING;
