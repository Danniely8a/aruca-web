# Aruca Web - despliegue

App Next.js 16 (App Router) desplegada en Docker. Dos entornos:

| Entorno | Puerto | Contenedor | Rama |
| --- | --- | --- | --- |
| Producción | `3000` | `aruca-web-prod` | `main` |
| Staging | `3001` | `aruca-web-staging` | `staging` |

## Base de datos

- **Supabase** (Auth + Storage + API) sigue siendo la fuente de verdad para autenticación y archivos.
- **Postgres local 17 + pgvector** (`aruca-postgres`, `127.0.0.1:5432`) contiene una **réplica exacta** del schema y datos de Supabase. Scripts de réplica en `/srv/aruca/shared/scripts/`.

## Variables de entorno

- Prod: `/srv/aruca/prod/env/.env`
- Staging: `/srv/aruca/staging/env/.env`
- Postgres: `/srv/aruca/shared/.env`

Nunca se versionan en el repo.

## Comandos

```bash
# Producción
cd /srv/aruca/prod && docker compose --env-file env/.env up -d --build

# Staging
cd /srv/aruca/staging && docker compose --env-file env/.env up -d --build

# Postgres
cd /srv/aruca/shared && docker compose -f docker-compose.postgres.yml --env-file .env up -d
```

## Flujo de trabajo

1. Los cambios van primero a la rama `staging` → GitHub Actions despliega en `:3001` (staging).
2. Una vez validado, se abre PR de `staging` → `main` → GitHub Actions despliega en `:3000` (producción).
3. `main` está protegida: solo se actualiza por PR desde `staging`.
