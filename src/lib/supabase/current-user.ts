import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string | null;
}

/**
 * Usuario autenticado de la petición.
 *
 * `auth.getSession()` no es fiable en servidor con @supabase/ssr (la sesión
 * no siempre se materializa en la cookie). Se aceptan las dos formas
 * habituales, en este orden:
 *   1. cabecera `Authorization: Bearer <access_token>`
 *   2. cookie de sesión de Supabase (navegador)
 */
export async function getCurrentUser(request: NextRequest): Promise<CurrentUser | null> {
  const authHeader = request.headers.get("authorization");
  const bearer =
    authHeader && authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;

  const supabase = await createClient();

  if (bearer) {
    const { data, error } = await supabase.auth.getUser(bearer);
    if (!error && data.user) return { id: data.user.id, email: data.user.email ?? null };
  }

  const { data, error } = await supabase.auth.getUser();
  if (!error && data.user) return { id: data.user.id, email: data.user.email ?? null };

  return null;
}
