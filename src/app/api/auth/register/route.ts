import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  let createdUserId: string | null = null;

  try {
    const body = await request.json();
    const { email, password, name, phone, company } = body;

    if (!email || !password || !name) {
      return NextResponse.json({ error: "Faltan datos obligatorios" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });

    if (error) {
      const message =
        error.message.toLowerCase().includes("already") || error.message.toLowerCase().includes("exist")
          ? "User already registered"
          : error.message;
      return NextResponse.json({ error: message }, { status: 400 });
    }

    createdUserId = data.user?.id ?? null;

    if (createdUserId) {
      // El trigger de Supabase crea la fila en public.users al crear el usuario
      // en auth. Aquí solo completamos los datos extra del registro.
      // Es un UPDATE (no upsert): si la fila aún no existe el FK fallaría con
      // 409, así que se reintenta con margen para el trigger.
      const extra: Record<string, string> = {};
      if (phone) extra.phone = phone;
      if (company) extra.company = company;

      if (Object.keys(extra).length > 0) {
        let saved = false;
        for (let attempt = 0; attempt < 4; attempt++) {
          const { error: profileError } = await supabase
            .from("users")
            .update(extra)
            .eq("id", createdUserId);

          if (!profileError) {
            saved = true;
            break;
          }
          // 409 / FK: el trigger aún no ha insertado la fila
          if (profileError.code !== "23503" && profileError.code !== "409") break;
          await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        }

        if (!saved) {
          console.error("register: no se pudieron guardar datos del perfil:", createdUserId);
          // No dejamos una cuenta a medias: se revierte la creación en auth.
          await supabase.auth.admin.deleteUser(createdUserId).catch(() => {});
          return NextResponse.json(
            { error: "No se pudo crear la cuenta. Intenta de nuevo." },
            { status: 500 }
          );
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("register: error inesperado:", err);
    if (createdUserId) {
      try {
        const supabase = createAdminClient();
        await supabase.auth.admin.deleteUser(createdUserId);
      } catch {
        // best effort
      }
    }
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
