"use client";

import { useEffect, useState } from "react";

export interface ProductCard {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  subcategory: string;
  image: string;
  shortDescription: string;
  price?: string;
  stock?: number;
  featured: boolean;
}

export interface CatalogQuery {
  q?: string;
  category?: string;
  subcategory?: string;
  brand?: string;
  sort?: "name" | "brand" | "category";
  featured?: boolean;
  page?: number;
  limit?: number;
}

interface ApiRow {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model?: string;
  category?: string;
  subcategory?: string;
  image?: string;
  short_description?: string;
  price?: string;
  stock?: number;
  featured?: boolean;
}

interface ApiResponse {
  items: ApiRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CatalogResult {
  items: ProductCard[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: boolean;
}

const cache = new Map<string, ApiResponse>();

function toQuery(q: CatalogQuery): string {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.category) p.set("category", q.category);
  if (q.subcategory) p.set("subcategory", q.subcategory);
  if (q.brand) p.set("brand", q.brand);
  if (q.sort) p.set("sort", q.sort);
  if (q.page) p.set("page", String(q.page));
  if (q.limit) p.set("limit", String(q.limit));
  if (q.featured) p.set("featured", "true");
  return p.toString();
}

function mapRow(row: ApiRow): ProductCard {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    brand: row.brand,
    model: row.model || "",
    category: row.category || "",
    subcategory: row.subcategory || "",
    image: row.image || "",
    shortDescription: row.short_description || "",
    price: row.price || undefined,
    stock: row.stock ?? undefined,
    featured: row.featured || false,
  };
}

export function useCatalog(query: CatalogQuery): CatalogResult {
  const qs = toQuery(query);
  const cached = cache.get(qs);

  const [result, setResult] = useState<CatalogResult>(() =>
    cached
      ? { items: cached.items.map(mapRow), total: cached.total, totalPages: cached.totalPages, loading: false, error: false }
      : { items: [], total: 0, totalPages: 1, loading: true, error: false }
  );

  useEffect(() => {
    // Si ya esta en cache, no vuelve a pedir.
    const hit = cache.get(qs);
    if (hit) {
      setResult({ items: hit.items.map(mapRow), total: hit.total, totalPages: hit.totalPages, loading: false, error: false });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    setResult((r) => ({ ...r, loading: true, error: false }));

    fetch(`/api/products?${qs}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as ApiResponse;
      })
      .then((data) => {
        if (cancelled) return;
        cache.set(qs, data);
        setResult({
          items: (data.items || []).map(mapRow),
          total: data.total ?? 0,
          totalPages: data.totalPages ?? 1,
          loading: false,
          error: false,
        });
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setResult((r) => ({ ...r, loading: false, error: true }));
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [qs]);

  return result;
}

export interface Facets {
  categories: { name: string; count: number }[];
  brands: { name: string; count: number }[];
  total: number;
}

export function useCatalogFacets(): Facets {
  const [facets, setFacets] = useState<Facets>({ categories: [], brands: [], total: 0 });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalog/facets")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setFacets({ categories: data.categories ?? [], brands: data.brands ?? [], total: data.total ?? 0 });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return facets;
}
