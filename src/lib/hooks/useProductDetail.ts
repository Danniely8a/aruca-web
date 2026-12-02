"use client";

import { useEffect, useState } from "react";

// Carga un solo producto por slug (antes se descargaba el catalogo completo).
export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  description: string;
  short_description: string;
  category: string;
  subcategory: string;
  image: string;
  images: string[];
  specs: Record<string, string>;
  features: string[];
  included: string;
  featured: boolean;
  price?: string;
  stock?: number;
  video_id?: string;
}

export interface RelatedCard {
  id: string;
  slug: string;
  name: string;
  brand: string;
  model: string;
  image: string;
  category: string;
  price?: string;
  stock?: number;
}

interface ApiResponse {
  product: ProductDetail;
  related: RelatedCard[];
}

interface State {
  product?: ProductDetail;
  related: RelatedCard[];
  loading: boolean;
  error: boolean;
}

const cache = new Map<string, ApiResponse>();

export function useProductDetail(slug: string): State & { reload: () => void } {
  const key = slug.toLowerCase();
  const [attempt, setAttempt] = useState(0);
  const cached = cache.get(key);
  const [state, setState] = useState<State>(() =>
    cached
      ? { product: cached.product, related: cached.related, loading: false, error: false }
      : { product: undefined, related: [], loading: true, error: false }
  );

  useEffect(() => {
    const hit = cache.get(key);
    if (hit) {
      setState({ product: hit.product, related: hit.related, loading: false, error: false });
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: false }));

    fetch(`/api/products/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) return null;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as ApiResponse;
      })
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setState({ product: undefined, related: [], loading: false, error: false });
          return;
        }
        cache.set(key, data);
        setState({ product: data.product, related: data.related ?? [], loading: false, error: false });
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setState((s) => ({ ...s, loading: false, error: true }));
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [key, slug, attempt]);

  return { ...state, reload: () => setAttempt((a) => a + 1) };
}
