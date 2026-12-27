# Auditoría de integración Frontend ↔ Backend

Fecha: 2026-09-22

Metodología: comparación de los routers reales del backend (`apps/s-store-backend/src/s_store_backend/**/presentation/http/*.py`) contra el cliente API generado por OpenAPI (`apps/web/src/lib/api/schema.ts`, regenerado en el commit `10f6c3c`, posterior al último cambio de backend) y el uso real en `apps/web/src/services/**` y `apps/web/src/features/**`. Al usar `openapi-fetch` con tipos generados, los mismatches de tipos "clásicos" (snake_case/camelCase, string vs number) quedan bloqueados por el compilador, así que el foco estuvo en gaps funcionales y de diseño.

## 1. Endpoints del backend NO integrados en el frontend

| Endpoint | Archivo backend | Evidencia |
|---|---|---|
| `GET /brands/{brand_id}` | `apps/s-store-backend/src/s_store_backend/catalog/presentation/http/brands.py:46-48` | `apps/web/src/services/admin-services/brand.ts` solo usa list/create/update/remove; nunca `GET /{brand_id}` |
| `GET /categories/{category_id}` | `apps/s-store-backend/src/s_store_backend/catalog/presentation/http/categories.py:49-51` | `apps/web/src/services/admin-services/category.ts` no lo invoca |
| `GET /sneakers/{sneaker_id}` | `apps/s-store-backend/src/s_store_backend/catalog/presentation/http/sneakers.py:102-104` | `apps/web/src/services/admin-services/sneaker.ts` solo usa `by-slug/{slug}`, nunca por id |
| `DELETE /sneakers/{sneaker_id}` | `apps/s-store-backend/src/s_store_backend/catalog/presentation/http/sneakers.py:136-143` | No hay llamada `DELETE("/sneakers/{sneaker_id}"` en `apps/web/src`; la UI admin solo permite archivar/publicar/despublicar, no borrar |

**Llamadas rotas (frontend → endpoint inexistente):** ninguna encontrada. Todos los paths usados en `apps/web/src/services/**` tienen contraparte real en `schema.ts`/backend.

### Severidad
- `DELETE /sneakers/{sneaker_id}` → **media**: puede ser intencional (solo archivar, nunca borrar físicamente), pero deja un endpoint administrativo sin cobertura de UI ni de pruebas de integración. Confirmar con el equipo si es deuda o decisión de producto.
- Los 3 `GET .../{id}` no usados → **baja**: redundantes porque el frontend ya obtiene esos datos por otras vías (listados paginados, `by-slug`). No representan riesgo funcional.

## 2. Contrato de códigos de error (specs `specs/007-admin-auth` y convención de traducción)

Comparados `CommonErrorCode` (`packages/python/shared/src/shared/domain/errors.py`), `CatalogErrorCode` (`.../catalog/domain/error_codes.py`) e `IdentityErrorCode` (`.../identity/domain/error_codes.py`) contra `ERROR_MESSAGES` en `apps/web/src/lib/i18n/error-messages.ts`.

**Resultado: sin hallazgos.** Cobertura 100% — todos los códigos tienen traducción, sin faltantes ni sobrantes. Los `field_error` types de Pydantic (`missing`, `string_too_short`, etc.) también están cubiertos en `VALIDATION_TYPE_MESSAGES`.

## 3. Roles / autorización (severidad media — hallazgo de diseño, no de contrato)

`require_role` en `apps/s-store-backend/src/s_store_backend/identity/presentation/http/dependencies.py:62-65` usa **igualdad estricta** (`user.role != role.value`), sin jerarquía de roles: un `SUPER_ADMIN` recibe 403 en los endpoints `require_admin` (brands/categories/sneakers/colorways/images).

El frontend (`apps/web/src/features/auth/api/permissions.ts:19-24`) refleja esto correctamente: la regla `{ prefix: "/admin", roles: [Role.ADMIN] }` excluye a `SUPER_ADMIN` de todo el panel excepto `/admin/usuarios`. Ambos lados son **consistentes entre sí**, pero es una decisión de producto no documentada explícitamente en `specs/007-admin-auth/spec.md`: un super-admin no puede gestionar catálogo, solo usuarios. Vale la pena confirmar si es intencional.

## 4. Otros puntos revisados sin hallazgos de severidad alta

- **Paginación**: `DEFAULT_PAGE_SIZE=20` / `MAX_PAGE_SIZE=100` (`packages/python/shared/src/shared/domain/pagination.py`) coinciden con las constantes usadas en frontend (`apps/web/src/features/admin/api/sneakers.ts:26-27`).
- **Filtro de precio**: el backend exige `CURRENCY_REQUIRED` si hay `min_price`/`max_price` sin `currency`; el frontend evita el error activamente (`apps/web/src/features/storefront/api/sneakers.ts:200-212`, `hasPriceFilter` gate).
- **Upload de imágenes**: el nombre de campo `file` en `FormData` (`apps/web/src/services/admin-services/image.ts:11`) coincide con el parámetro `file: UploadFile` de `read_image_upload` (`apps/s-store-backend/.../image_upload.py:31`).
- **Enums**: `Role`, `Gender`, `Currency`, `SneakerStatus`, `SneakerSort`, `ErrorCode` se re-exportan desde el `schema.ts` generado, por lo que no hay deriva posible mientras se regenere tras cada cambio de backend.

## Resumen de acciones sugeridas (sin implementar)

1. Decidir si `DELETE /sneakers/{sneaker_id}` debe exponerse en la UI admin o si debe eliminarse del backend por no usarse.
2. Confirmar con el equipo de producto si la exclusión de `SUPER_ADMIN` del panel de catálogo es intencional; de serlo, documentarlo en `specs/007-admin-auth/spec.md`.
3. Los `GET .../{id}` no usados no requieren acción inmediata; revisar solo si se agregan pruebas de integración por endpoint.

## Guía para levantar el proyecto en local

### Requisitos

- Node 24.x y pnpm 10.33.4 (`corepack enable` lo resuelve desde `packageManager`).
- Python 3.14 y [uv](https://docs.astral.sh/uv/).
- Docker, para PostgreSQL.

### 1. Instalar dependencias

Desde la raíz del repo:

```bash
pnpm install
uv sync
```

### 2. Base de datos

```bash
docker compose --env-file apps/s-store-backend/.env.development -f apps/s-store-backend/compose.yaml up -d
```

Define `POSTGRES_PASSWORD` y `REDIS_PASSWORD` en el archivo privado antes de ejecutar el comando. El entorno expone PostgreSQL en `localhost:5434` y Redis en `localhost:6379`. Consulta la [configuración de la API](apps/s-store-backend/README.md) si usas Compose sin Aspire.

### 3. Variables de entorno

Los `.env*` están ignorados por git; se parte de los `.env.example`.

`apps/s-store-backend/.env.development`:

```env
DATABASE_URL=
REDIS_URL=
POSTGRES_PASSWORD=
REDIS_PASSWORD=
DATABASE_ECHO=false
DATABASE_POOLED=false
CORS_ORIGINS=["http://localhost:4321"]
CLOUDINARY_CLOUD_NAME=<tu-cloud-name>
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
CLOUDINARY_FOLDER=s-store/development
JWT_SECRET=
JWT_EXPIRES_MINUTES=480
```

`apps/web/.env.development`:

```env
API_URL=http://localhost:8000
```

Sin `JWT_SECRET` en desarrollo se genera uno aleatorio en cada arranque, lo que invalida las sesiones al reiniciar. Las credenciales de Cloudinary solo se necesitan para subir imágenes.

### 4. Migraciones y usuario administrador

Desde `apps/s-store-backend`:

```bash
uv run alembic upgrade head
uv run create-super-admin --email admin@example.com --name "Admin"
```

El CLI pide la contraseña de forma oculta, o la lee de la variable `SUPER_ADMIN_PASSWORD`.

### 5. Arrancar backend y frontend

En dos terminales, desde la raíz:

```bash
uv run s-store-backend
pnpm dev:web
```

| Servicio | URL |
|---|---|
| Backend (FastAPI) | http://127.0.0.1:8000 (documentación en `/docs`) |
| Frontend (Astro) | http://localhost:4321 |
| Panel admin | http://localhost:4321/admin/login |

El navegador llama a `/api/*` del propio frontend, que reenvía la petición al backend según `API_URL`. Por eso no hay problemas de CORS ni de cookies entre dominios.

### 6. Comandos habituales

| Tarea | Comando |
|---|---|
| Tests del backend | `uv run pytest` |
| Lint, formato y tipos del frontend | `pnpm lint`, `pnpm format`, `pnpm typecheck` |
| Regenerar tipos de la API (con el backend levantado) | `pnpm --filter web api:types` |
| Nueva migración | `uv run alembic revision --autogenerate -m "mensaje"` desde `apps/s-store-backend` |

### Notas

- El rol `SUPER_ADMIN` solo accede a `/admin/usuarios`; para gestionar el catálogo hace falta un usuario `ADMIN` (ver sección 3).
- Este `.md` no documenta el despliegue en Vercel: la configuración está en `vercel.json` (dos servicios, `web` y `api`).

## 7. Plan pendiente: cambio de contraseña del administrador

El backend ya expone `POST /auth/password`. Falta integrar la experiencia completa en el frontend y cubrirla con pruebas.

### Pasos

1. Regenerar `apps/web/src/lib/api/schema.ts` cuando cambie el contrato backend.
2. Agregar `changePassword` en `apps/web/src/services/admin-services/auth.ts`.
3. Crear formulario protegido dentro del panel de administrador con contraseña actual, nueva contraseña y confirmación.
4. Agregar mostrar/ocultar contraseña y validación cliente igual o más estricta que `PasswordStr`.
5. Mostrar errores traducidos de credenciales inválidas, validación y sesión expirada.
6. Deshabilitar el formulario durante la petición y limpiar campos después de éxito.
7. Agregar pruebas del servicio, componente y endpoint.
8. Verificar que contraseñas nunca aparezcan en logs, URL, analytics ni mensajes de error.

### Criterios de aceptación

- Administrador autenticado puede cambiar su propia contraseña.
- Contraseña actual incorrecta no modifica la cuenta.
- Nueva contraseña y confirmación deben coincidir.
- Nueva contraseña funciona en un nuevo login.

## 8. Plan pendiente: recuperación de contraseña por email con Resend

Esta funcionalidad no existe aún end-to-end. Requiere flujo backend, proveedor de email y pantallas frontend.

### Backend

1. Definir endpoints públicos:
   - `POST /auth/password-recovery/request` con email.
   - `POST /auth/password-recovery/confirm` con token y nueva contraseña.
2. Crear almacenamiento para tokens con hash del token, usuario, expiración, uso y timestamps.
3. Generar token criptográficamente seguro. Guardar solo su hash.
4. Enviar enlace HTTPS de un solo uso.
5. Responder igual para email existente y no existente. Evitar enumeración de usuarios.
6. Invalidar tokens usados, expirados o reemplazados por una solicitud posterior.
7. Aplicar rate limit por email e IP. No guardar secretos en logs.
8. Integrar Resend mediante cliente async y variables:

   ```env
   RESEND_API_KEY=<clave-de-resend>
   RESEND_FROM_EMAIL=no-reply@dominio-verificado.com
   FRONTEND_URL=https://tienda.example.com
   ```

9. Verificar dominio remitente en Resend. No usar dirección de prueba en producción.
10. Agregar migración, servicio de email, templates y pruebas unitarias.

### Frontend

1. Agregar servicio para solicitar recuperación y confirmar nueva contraseña.
2. Crear ruta pública `/admin/recuperar-contrasena` con formulario de email.
3. Mostrar mensaje neutro: `Si existe una cuenta, recibirás un email con instrucciones.`
4. Crear ruta pública `/admin/restablecer-contrasena?token=...`.
5. Validar nueva contraseña y confirmación antes de enviar.
6. Manejar token ausente, inválido, expirado y ya utilizado.
7. No persistir token en localStorage. Limpiar token de la URL cuando sea posible.
8. Agregar enlace desde login y mensajes accesibles.

### Pruebas y despliegue

- Backend: token válido, expirado, usado, reemplazado, email desconocido, rate limit y fallo de Resend.
- Frontend: estados de carga, éxito, error y token inválido.
- Integración: email recibido, enlace funcional y contraseña nueva usable.
- Seguridad: HTTPS, token de un solo uso, logs sin secretos y anti-enumeración.
- Producción: configurar `RESEND_API_KEY`, remitente verificado, `FRONTEND_URL` y migraciones antes de habilitar enlaces.
