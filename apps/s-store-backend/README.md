# API de s-store

Desde la raíz, `pnpm dev` prepara los servicios, migraciones y cuentas locales con Aspire. La [documentación de FastAPI](http://localhost:8000/docs) muestra el contrato de cada operación.

## Listados

Todos admiten `page` desde 1 y `size` de 1 a 100, con 20 elementos por defecto. La respuesta incluye `items`, `total`, `page`, `size` y `pages`. Usa `descending=true` para invertir el orden. Los empates se resuelven por identificador. Los filtros se aplican antes de calcular totales y páginas.

| Recurso                           | Filtros                                                                                                                               | Valores de `sort`                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `/brands` y `/categories`         | `q` busca en el nombre y el slug                                                                                                      | `NAME` por defecto, `SLUG`                                |
| `/users`                          | `q` busca en nombre y correo, `role` admite `ADMIN` o `SUPER_ADMIN`, `is_active` admite `true` o `false`                              | `NAME` por defecto, `EMAIL`, `ROLE`, `CREATED_AT`         |
| `/catalog/sneakers` y `/sneakers` | `q`, `brand`, `category`, `brand_id`, `category_id`, `gender`, `shoe_size`, `color`, `min_price`, `max_price`, `currency`, `in_stock` | `CREATED_AT` por defecto, `NAME`, `PRICE`, `RELEASE_DATE` |

La búsqueda admite hasta 100 caracteres. `/catalog/sneakers` solo muestra modelos publicados. `/sneakers` exige el rol `ADMIN` y admite además `status`. Los usuarios requieren el rol `SUPER_ADMIN`. Al crear o modificar una marca o categoría puedes proporcionar un `slug` válido y único. Si lo omites se deriva del nombre.

## Límites y caché

Aspire crea Redis en un puerto dinámico y configura `REDIS_URL` en la API. Se cuentan peticiones por IP en ventanas de `RATE_LIMIT_WINDOW_SECONDS` segundos, 60 por defecto. Cada grupo tiene un contador independiente.

| Variable           | Grupo                                   | Peticiones por ventana |
| ------------------ | --------------------------------------- | ---------------------: |
| `RATE_LIMIT_AUTH`  | Inicio de sesión y cambio de contraseña |                     10 |
| `RATE_LIMIT_READ`  | Lecturas                                |                    240 |
| `RATE_LIMIT_WRITE` | Otras escrituras                        |                     60 |

Al superar el límite, la API devuelve HTTP 429, código `RATE_LIMITED` y la espera en segundos en `Retry-After`. La IP procede de la conexión que recibe Uvicorn. Configura `FORWARDED_ALLOW_IPS` solo con las direcciones de los proxies de confianza que sustituyan las cabeceras reenviadas.

Solo se guardan en caché las respuestas correctas del listado, el detalle y las facetas de `/catalog`. Una escritura satisfactoria del catálogo invalida su generación. Las entradas caducan al cabo de `CATALOG_CACHE_TTL_SECONDS` segundos, 60 por defecto. Si falta Redis o falla, se consulta la base de datos y se cuentan las peticiones en la memoria de cada proceso. Durante ese intervalo los contadores dejan de compartirse. La instancia que no pudo invalidar reintenta antes de leer la caché. Otra réplica puede ver datos anteriores hasta la siguiente invalidación o el vencimiento.

### Redis en Vercel

Conecta Upstash for Redis desde el Marketplace de Vercel y comprueba que la integración proporcione `REDIS_URL` con TLS (`rediss://`). La API usa el protocolo Redis. Las variables de la API REST de Upstash por sí solas no bastan. Tras conectar el servicio hay que crear un nuevo despliegue para que reciba las variables.

La API usa `VERCEL_ENV` para separar las claves de caché y los contadores de Preview y Production, incluso si ambos usan `APP_ENV=production`. Fuera de Vercel usa `APP_ENV`. Si se comparte una instancia, los entornos comparten también la cuota y las credenciales. Para aislar el acceso, usa instancias independientes.

## Compose sin Aspire

Copia `.env.example` a un archivo privado `.env.development` y configura `POSTGRES_PASSWORD` y `REDIS_PASSWORD`. Define `DATABASE_URL` y `REDIS_URL` con esas credenciales para PostgreSQL en el puerto 5434 y Redis en el 6379 de localhost. Usa credenciales distintas, codificadas para URL. Conserva la contraseña original de cualquier volumen ya inicializado. Sin Aspire, desde este directorio ejecuta

```bash
docker compose --env-file .env.development up -d
uv run --frozen alembic upgrade head
uv run --frozen s-store-backend
```

En producción inyecta las credenciales desde el gestor de secretos. Define `APP_ENV=production` y una clave `JWT_SECRET` privada. Usa una instancia de Redis separada por entorno.

## Pruebas

Desde la raíz del repositorio ejecuta `uv run --frozen pytest -q`. Las pruebas por defecto usan SQLite temporal. Para las comprobaciones entre procesos y de caducidad de caché, define `TEST_REDIS_URL` con una instancia de Redis aislada. Para probar el repositorio de modelos con PostgreSQL, configura `TEST_DATABASE_URL` exclusivamente con una base de pruebas desechable. La prueba de repositorio elimina y recrea las tablas.
