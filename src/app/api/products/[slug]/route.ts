import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeAssetPath } from "@/lib/utils/assetPath";

// Producto individual por slug (+ relacionados). Evita enviar todo el catalogo.
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const decoded = (() => {
    try {
      return decodeURIComponent(slug);
    } catch {
      return slug;
    }
  })();

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .ilike("slug", decoded.replace(/[%,()]/g, ""))
    .limit(1)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const { data: related } = await supabase
    .from("products")
    .select("id,slug,name,brand,model,image,category,price,stock")
    .or(`brand.eq.${data.brand},category.eq.${data.category}`)
    .neq("id", data.id)
    .limit(4);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const normalizeImages = (rows: any[]) =>
    rows.map((row) => ({ ...row, image: normalizeAssetPath(row.image as string | undefined) }));

  return NextResponse.json(
    { product: normalizeImages([data])[0], related: normalizeImages(related ?? []) },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
