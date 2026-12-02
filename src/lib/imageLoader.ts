import type { ImageLoaderProps } from "next/image";

// Loader propio con images.weserv.nl (CDN open-source, gratis, sin cuota).
// Mejoras de rendimiento frente a la version anterior:
// - Ancho maximo 1920px (antes se pedian 3840px para tarjetas de 250px).
// - Ancho redondeado a multiplos de 32 para reutilizar cache.
// - Calidad acotada 60-85 y salida WebP (buen soporte y ligero).
const MAX_WIDTH = 1920;

export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  // Ya NO se usa (next.config.ts usa el optimizador nativo de Next + sharp).
  // Se conserva solo por compatibilidad; no debe volver a apuntar a weserv.nl.
  const q = Math.min(85, Math.max(60, quality ?? 75));
  const rounded = Math.round(Math.min(MAX_WIDTH, Math.max(48, width)) / 32) * 32;

  const origin = src.startsWith("http")
    ? src.replace(/^https?:\/\//, "")
    : `arucamaquinarias.com${src.startsWith("/") ? src : `/${src}`}`;

  const params = new URLSearchParams({
    url: origin,
    w: String(Math.max(48, rounded)),
    q: String(q),
    output: "webp",
    fit: "inside",
  });

  return `https://images.weserv.nl/?${params.toString()}`;
}
