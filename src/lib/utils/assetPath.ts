/**
 * Normaliza la ruta pública de una imagen.
 *
 * Los archivos de `public/assets` se guardan con nombres "seguros": sin
 * espacios, sin acentos y en minúsculas, para que las URLs funcionen igual en
 * Linux, macOS, Windows y CDNs. Algunos registros antiguos de la BD conservan
 * el nombre original ("Titebond III 1.8.jpg"), así que se normaliza al servir
 * en lugar de depender de la coincidencia exacta con el sistema de archivos.
 */
export function normalizeAssetPath(path?: string | null): string {
  if (!path || !path.startsWith("/assets/")) return path ?? "";

  const dir = path.slice(0, path.lastIndexOf("/") + 1);
  const file = path.slice(path.lastIndexOf("/") + 1);

  const safe = file
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita acentos
    .replace(/\s+/g, "-") // espacios -> guiones
    .toLowerCase();

  return dir + safe;
}
