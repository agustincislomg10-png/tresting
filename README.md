# Florus Network API (Backend)

Backend de Florus Network construido con NestJS. Incluye autenticación con Discord OAuth2, sincronización de roles desde el servidor de Discord, JWT para sesiones y endpoints para usuarios, formularios, posts y tickets.

## Características

- Autenticación con Discord (flujo OAuth2 con intercambio de `code`).
- Redirección de callback del backend al frontend con `token` (flujo alternativo).
- Sincronización de roles desde Discord mediante bot y mapeo a roles internos.
- JWT para proteger endpoints y mantener sesión.
- CORS configurado para el frontend.
- Rate limiting configurable.

## Requisitos

- Node.js 18+
- MySQL

## Configuración

1. Instalar dependencias:

```bash
npm install
```

2. Crear `.env` en `backend/` (ver `.env.example`) y completar:

```env
# Database
DATABASE_URL="mysql://root@localhost:3306/florus"

# Discord OAuth2
DISCORD_CLIENT_ID=xxxxxxxxxxxxxxxx
DISCORD_CLIENT_SECRET=xxxxxxxxxxxxxxxx
DISCORD_BOT_TOKEN=xxxxxxxxxxxxxxxx
DISCORD_GUILD_ID=xxxxxxxxxxxxxxxx
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
DISCORD_CALLBACK_URL=http://localhost:3001/api/auth/discord/callback

# JWT
JWT_SECRET=your_super_secret_jwt_key_here

# Application
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
PORT=3001

# Discord Redirect URI (debe coincidir EXACTAMENTE con el registrado en la app de Discord)
DISCORD_REDIRECT_URI=http://localhost:5173/auth/callback

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=10
```

3. En el Developer Portal de Discord registra AMBAS URLs según el flujo que vayas a usar:
   - `DISCORD_REDIRECT_URI` (frontend): `http://localhost:5173/auth/callback`.
   - `DISCORD_CALLBACK_URL` (backend): `http://localhost:3001/api/auth/discord/callback`.
   Si usas ambos flujos, agrega ambas como Redirects válidos en la app.

## Desarrollo

```bash
npm run start:dev
```

Al iniciar verás en consola:

- Puerto y URL de la API (`http://localhost:3001`).
- CORS habilitado para `http://localhost:5173`.
- Bot de Discord conectado.

## Flujo de Autenticación

Existen dos modos soportados:

1) Frontend inicia el flujo y el backend intercambia el `code`:

- El botón del frontend redirige a Discord con `response_type=code`, `client_id`, `redirect_uri` y `scope` (`identify email guilds`).
- Discord redirige al frontend `GET /auth/callback?code=...&state=...`.
- El frontend llama al backend `POST /auth/discord` con el `code`.
- El backend intercambia el `code` por `access_token`, obtiene el usuario de Discord, valida/sincroniza roles y devuelve `{ access_token, user }`.

2) Backend inicia el flujo y devuelve `token` al frontend:

- `GET /auth/discord` (protegido por guard) redirige a Discord.
- `GET /auth/discord/callback` realiza login y redirige al frontend a `/auth/callback?token=...`.

Variables relevantes:
- `DISCORD_REDIRECT_URI`: usado por el flujo iniciado en el frontend.
- `DISCORD_CALLBACK_URL`: usado por la estrategia Passport cuando el flujo lo inicia el backend.

Ambos flujos son compatibles con el frontend actual.

## Endpoints Principales

- `POST /auth/discord` – Intercambia `code` por sesión (OAuth2).
- `GET /auth/discord/callback` – Callback del flujo backend → redirige con `token`.
- `GET /auth/profile` – Perfil del usuario (JWT requerido).
- `POST /auth/logout` – Cerrar sesión.
- `GET /auth/test-roles/:discordId` – Prueba de sincronización de roles.

## Roles y Sincronización

- El backend obtiene roles del miembro en Discord (si el bot está disponible) y los mapea a roles internos definidos en `app.constants.ts`.
- Si no hay roles o el bot no está listo, el rol por defecto es `USER`.

### Jerarquía y permisos

- Jerarquía aplicada: `ADMIN > MODERATOR (MOD) > STAFF > MEDIA > USER`.
- Solo se asigna al usuario su rol interno con mayor privilegio. Si un usuario tiene varios roles en Discord, se evalúan todos y se guarda únicamente el más alto.
- Los permisos por rol están definidos en `src/common/constants/app.constants.ts` dentro de `ROLE_PERMISSIONS`.

### Mapeo desde Discord

- El mapeo de roles de Discord a roles internos se define en `DISCORD_ROLE_MAPPING` dentro de `src/common/constants/app.constants.ts`.
- Ejemplos de mapeo soportado:
  - `ADMIN`, `Admin`, `Dev` → `ADMIN`
  - `Mod`, `Mod+`, `Junior Mod`, `Moderator`, `MOD` → `MODERATOR`
  - `Staff Manager`, `STAFF` → `STAFF`
  - `Media Team`, `Content Creator` → `MEDIA`
  - `Member`, `Verified`, `Support`, `Trial-Mod` → `USER`

### Añadir más roles o permisos

- Para añadir un nuevo rol interno, modifica `USER_ROLES` y actualiza:
  - Su posición en `ROLE_HIERARCHY` (para determinar prioridad).
  - Sus permisos en `ROLE_PERMISSIONS`.
  - Opcional: añade sus equivalentes en Discord dentro de `DISCORD_ROLE_MAPPING`.
- Ruta de referencia: `src/common/constants/app.constants.ts`.

### Respuestas del backend y reflejo en el frontend

- En `POST /auth/discord` y `GET /auth/profile` el backend retorna:
  - `user.roles`: array con el rol asignado (primer elemento es el más alto).
  - `user.permissions`: permisos derivados del rol asignado.
- Endpoint auxiliar para visualizar configuración:
  - `GET /auth/roles-config` devuelve `{ hierarchy, roles, permissions, discordMapping }`.

### Notas de integración

- Si el frontend usa comprobaciones de rol (`hasRole`) con jerarquía estática, asegúrate de mantener coherente la jerarquía entre frontend y backend o consumir `GET /auth/roles-config` para mostrar la configuración actual.

## Troubleshooting

- `invalid_grant: Invalid "code" in request`:
  - Asegúrate de que `DISCORD_REDIRECT_URI` coincide EXACTAMENTE con el `redirect_uri` usado en la autorización.
  - Si usas el flujo backend, comprueba `DISCORD_CALLBACK_URL` y que está registrado como Redirect en Discord.
  - Evita reutilizar el mismo `code` (el frontend ya incluye un guard para prevenir doble intercambio en desarrollo).
  - Verifica que los scopes (`identify email guilds`) coinciden.

## Licencia

Uso interno para Florus Network.
