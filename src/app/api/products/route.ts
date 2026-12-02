import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeAssetPath } from "@/lib/utils/assetPath";

// Catalogo paginado: devuelve solo los campos que la tarjeta necesita.
// Antes: 1.7 MB de JSON con todo. Ahora: ~30 KB por pagina (24 productos) + facetas cacheadas.

const CARD_COLUMNS = [
  "id",
  "slug",
  "name",
  "brand",
  "model",
  "category",
  "subcategory",
  "image",
  "short_description",
  "price",
  "stock",
  "featured",
].join(",");

const MAX_PAGE_SIZE = 48;
const DEFAULT_PAGE_SIZE = 24;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim();
  const category = url.searchParams.get("category") || "";
  const subcategory = url.searchParams.get("subcategory") || "";
  const brand = url.searchParams.get("brand") || "";
  const sort = url.searchParams.get("sort") || "name";
  const featured = url.searchParams.get("featured");
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const limit = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, parseInt(url.searchParams.get("limit") || String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE)
  );

  const supabase = createAdminClient();

  // PostgREST aplica el filtro, el orden y la paginacion en Postgres usando indices.
  let query = supabase
    .from("products")
    .select(CARD_COLUMNS, { count: "exact" });

  if (category) query = query.eq("category", category);
  if (subcategory) query = query.eq("subcategory", subcategory);
  if (brand) query = query.ilike("brand", brand);
  if (featured === "true") query = query.eq("featured", true);

  if (q) {
    // Busqueda en nombre, marca y modelo (el indice pg_trgm acelera el ilike).
    const safe = q.replace(/[%,()]/g, "").slice(0, 80);
    query = query.or(
      `name.ilike.%${safe}%,brand.ilike.%${safe}%,model.ilike.%${safe}%,description.ilike.%${safe}%`
    );
  }

  switch (sort) {
    case "brand":
      query = query.order("brand", { ascending: true }).order("name", { ascending: true });
      break;
    case "category":
      query = query.order("category", { ascending: true }).order("name", { ascending: true });
      break;
    default:
      query = query.order("name", { ascending: true });
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, error, count } = await query.range(from, to);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const total = count ?? 0;

  // Las rutas se guardan con el nombre original; el archivo está normalizado.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items = ((data ?? []) as any[]).map((row) => ({
    ...row,
    image: normalizeAssetPath(row.image as string | undefined),
  }));

  return NextResponse.json(
    {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
    {
      headers: {
        // Cache en el CDN de Vercel y en el navegador; la lista cambia poco.
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
        Vary: "Accept-Encoding",
      },
    }
  );
}
