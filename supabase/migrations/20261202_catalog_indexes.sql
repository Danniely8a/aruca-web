-- Indices para el catalogo paginado (filtros + orden + busqueda)
-- Ejecutar en Supabase (SQL Editor) y en el Postgres local.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Orden por nombre (consulta por defecto del catalogo)
CREATE INDEX IF NOT EXISTS idx_products_name ON public.products (name);

-- Filtros exactos
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);
CREATE INDEX IF NOT EXISTS idx_products_subcategory ON public.products (subcategory);
CREATE INDEX IF NOT EXISTS idx_products_brand_lower ON public.products (lower(brand));

-- Combinados para el caso mas comun (filtrar por categoria y ordenar por nombre)
CREATE INDEX IF NOT EXISTS idx_products_category_name ON public.products (category, name);
CREATE INDEX IF NOT EXISTS idx_products_brand_name ON public.products (lower(brand), name);

-- Busqueda textual (name ILIKE '%q%', model ILIKE, brand ILIKE)
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON public.products USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_model_trgm ON public.products USING gin (model gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_brand_trgm ON public.products USING gin (brand gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_products_description_trgm ON public.products USING gin (description gin_trgm_ops);

-- Destacados
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (featured) WHERE featured = true;
