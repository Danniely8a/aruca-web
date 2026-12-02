import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Facetas del catalogo (categorias, subcategorias y marcas con sus conteos).
// Se calculan agregando en Postgres y se cachean de forma agresiva: cambian poco.
export const revalidate = 300;

export async function GET() {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("products")
    .select("category,subcategory,brand");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const categories = new Map<string, number>();
  const subcategories = new Map<string, { count: number; category: string }>();
  const brands = new Map<string, { count: number; label: string }>();

  for (const row of data ?? []) {
    const category = (row.category || "").trim();
    const subcategory = (row.subcategory || "").trim();
    const brand = (row.brand || "").trim();

    if (category) categories.set(category, (categories.get(category) || 0) + 1);
    if (subcategory) {
      const key = `${category}::${subcategory}`;
      const prev = subcategories.get(key);
      subcategories.set(key, { count: (prev?.count || 0) + 1, category });
    }
    if (brand) {
      const key = brand.toLowerCase();
      const prev = brands.get(key);
      brands.set(key, { count: (prev?.count || 0) + 1, label: prev?.label || brand });
    }
  }

  const bySpanishName = (a: string, b: string) => a.localeCompare(b, "es");

  return NextResponse.json(
    {
      categories: [...categories.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => bySpanishName(a.name, b.name)),
      subcategories: [...subcategories.entries()]
        .map(([, v]) => v)
        .filter((v) => v.category)
        .map((v) => ({ name: v.category, count: v.count })),
      brands: [...brands.values()]
        .map((v) => ({ name: v.label, count: v.count }))
        .sort((a, b) => bySpanishName(a.name, b.name)),
      total: (data ?? []).length,
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
      },
    }
  );
}
