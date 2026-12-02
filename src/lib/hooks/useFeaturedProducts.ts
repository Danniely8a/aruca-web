"use client";

import { useEffect, useState } from "react";
import type { ProductCard } from "@/lib/hooks/useCatalog";

// Destacados para la home: solo 7 productos, no el catalogo completo.
const CACHE_KEY = "featured-products:v1";
const LIMIT = 7;

function readCache(): ProductCard[] | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function useFeaturedProducts(): ProductCard[] {
  const [products, setProducts] = useState<ProductCard[]>([]);

  useEffect(() => {
    const cached = readCache();
    if (cached) {
      setProducts(cached);
      return;
    }

    let cancelled = false;
    fetch(`/api/products?featured=true&limit=${LIMIT}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.items) return;
        const items: ProductCard[] = data.items.map((row: Record<string, unknown>) => ({
          id: row.id as string,
          slug: row.slug as string,
          name: row.name as string,
          brand: row.brand as string,
          model: (row.model as string) || "",
          category: (row.category as string) || "",
          subcategory: (row.subcategory as string) || "",
          image: (row.image as string) || "",
          shortDescription: (row.short_description as string) || "",
          price: (row.price as string) || undefined,
          stock: row.stock as number | undefined,
          featured: true,
        }));
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(items));
        setProducts(items);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return products;
}
