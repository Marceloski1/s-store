# s-store

## Desarrollo local con Aspire

Necesitas Docker activo, .NET SDK 10, la CLI de Aspire 13.6.5, Node.js 24, pnpm 10.33.4 y uv con Python 3.14. Docker debe tener disponibles las imágenes `postgres:18-alpine` y `dpage/pgadmin4:latest`. Aspire usa exclusivamente las copias locales de esas imágenes. Para Redis usa `redis:8-alpine` y la descarga solo si falta.

Desde la raíz del repositorio, ejecuta

```bash
pnpm dev
```

El [AppHost](apphost.cs) inicia PostgreSQL, Redis y pgAdmin, aplica las migraciones de Alembic, prepara las cuentas locales y arranca FastAPI. Cuando la API está lista, inicia Astro con pnpm. La primera ejecución puede descargar dependencias de NuGet, Python y Node.js.

| Servicio       | Dirección local                       |
| -------------- | ------------------------------------- |
| Tienda         | http://localhost:4322/sneakers        |
| Administración | http://localhost:4322/admin/login     |
| FastAPI        | http://localhost:8000/docs            |
| pgAdmin        | http://localhost:5050                 |
| PostgreSQL     | `localhost:5434` · base `s_store_dev` |

Abre el enlace de acceso al panel de Aspire que aparece en la terminal. Si el navegador no reconoce el certificado local, usa `pnpm dev --launch-profile http`. Pulsa Ctrl+C para detener los servicios.

Para trabajar en segundo plano, usa estos comandos desde la raíz.

```bash
pnpm aspire start
pnpm aspire describe
pnpm aspire logs api
pnpm aspire stop
```

Para ejecutar solo Astro usa `pnpm dev:web` y configura `API_URL` en `apps/web/.env`.

### Acceso al panel local

El recurso `seed` ejecuta `uv run --frozen seed-dev` después de las migraciones. Solo opera en la base local `s_store_dev` en modo desarrollo. Crea las cuentas que faltan y conserva las contraseñas, permisos y estado de las cuentas existentes.

| Cuenta                | Acceso                        | Secreto de Aspire     |
| --------------------- | ----------------------------- | --------------------- |
| `admin@s-store.local` | Catálogo, marcas y categorías | `seed-admin-password` |
| `owner@s-store.local` | Gestión de usuarios           | `seed-owner-password` |

Aspire genera y guarda las contraseñas iniciales en los secretos de usuario de .NET. Para consultarlas en tu equipo después del primer arranque, ejecuta

```bash
dotnet user-secrets list --id s-store-apphost | grep 'Parameters:seed-'
```

Si cambias una contraseña en el panel, usa la nueva. El secreto inicial se conserva sin cambios.

### Datos y configuración

Aspire proporciona `DATABASE_URL` a Alembic, al seeder y a FastAPI. También configura `REDIS_URL` en FastAPI y `API_URL` en Astro. Gestiona las credenciales de PostgreSQL y conserva los datos en un volumen de Docker entre reinicios.

El [Compose del backend](apps/s-store-backend/compose.yaml) usa otro volumen y el mismo puerto 5434. Si está activo, detenlo antes de iniciar Aspire.

Consulta la [guía de la API](apps/s-store-backend/README.md) para los filtros, el orden, los límites de peticiones, la caché de Redis y las pruebas con pytest.

## Componentes de la interfaz

Los componentes compartidos están en `packages/node/ui`. Para agregar uno con shadcn/ui, ejecuta desde la raíz

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

Puedes importarlo en un archivo de Astro de esta forma.

```astro
---
import { Button } from "@workspace/ui/components/button"
---

<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Astro App</title>
  </head>
  <body>
    <div class="grid h-screen place-items-center content-center">
      <Button>Button</Button>
    </div>
  </body>
</html>
```
