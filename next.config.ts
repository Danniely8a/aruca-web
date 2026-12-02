import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Next.js comprime (gzip) las respuestas de Node por defecto; se desactiva con esto.
  // compile: usa compresion nativa sin volver a comprimir imagenes ya optimizadas.
  // Salida standalone: imagen Docker minima (solo dependencias necesarias).
  output: "standalone",

  compress: true,

  // Quita el header "X-Powered-By: Next.js"
  poweredByHeader: false,

  images: {
    // Optimizador nativo de Next.js + sharp (self-hosted).
    // Se elimino images.weserv.nl: anadia ~1.9s por imagen y dependia de un tercero.
    // Calidades y tamanos limitados para no generar variantes infinitas.
    qualities: [60, 75, 85],
    formats: ["image/webp"],
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1536, 1920],
    imageSizes: [48, 64, 96, 128, 200, 256, 320, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ocuafmydwitrhxhtuole.supabase.co",
      },
    ],
  },

  async headers() {
    return [
      {
        // Assets inmutables de Next.js
        source: "/_next/static/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        // Imagenes publicas: cachear 30 dias (si cambia el nombre, nueva URL)
        source: "/assets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
