-- Restringe la lectura de perfiles: cada usuario solo puede leer su propia fila.
--
-- Antes existía una política "Service role full access" con roles {public} y
-- USING (true), lo que permitía a cualquiera (incluso sin sesión) leer la
-- tabla completa: nombres, emails, teléfonos y empresas de todos los clientes.
--
-- El service_role de Supabase ya omite RLS por su propio rol, por lo que la
-- política era innecesaria para el backend y solo abría la fuga.
--
-- Aplicar: psql (proyecto Supabase) o SQL Editor. Idempotente.

-- 1) Eliminar la política que abría la tabla
DROP POLICY IF EXISTS "Service role full access" ON public.users;

-- 2) Asegurar la política de lectura propia (recrear por si no existe)
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
CREATE POLICY "Users can read own profile"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- 3) Actualizar solo la propia fila
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 4) Insertar solo la propia fila (el trigger de alta crea el perfil)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;
CREATE POLICY "Users can insert own profile"
  ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- 5) El perfil debe existir aunque el correo aún no esté confirmado,
--    para que RLS no muestre huecos durante el registro.
