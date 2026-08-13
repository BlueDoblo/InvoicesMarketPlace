# 🌿 Yerbal — Plataforma de facturas

## Inicio rápido con GitHub Codespaces

1. Subí este repo a GitHub (nuevo repo, subís el ZIP descomprimido)
2. Click en **Code → Create codespace on main**
3. Esperá ~3 min (instala deps, MySQL, migra y siembra automáticamente)
4. Completá las credenciales de Google en `.env` (ver abajo)
5. Ejecutá `npm run dev`

---

## Configurar Google OAuth (obligatorio)

1. Ir a https://console.cloud.google.com/apis/credentials
2. Crear proyecto → **Credenciales → ID de cliente OAuth 2.0 → Aplicación web**
3. En **URIs de redireccionamiento autorizados** agregar:
   - `http://localhost:3000/auth/google/callback`
   - `https://TU-CODESPACE-3000.app.github.dev/auth/google/callback`
   - La URL de Codespaces la encontrás en la pestaña **Ports** del IDE
4. Copiar Client ID y Client Secret en `.env`:

```env
GOOGLE_CLIENT_ID="tu-client-id"
GOOGLE_CLIENT_SECRET="tu-client-secret"
GOOGLE_CALLBACK_URL="https://TU-CODESPACE-3000.app.github.dev/auth/google/callback"
```

> ⚠️ Cada vez que creás un nuevo Codespace cambia la URL. Actualizá el callback en Google Console y en `.env`.

---

## Roles y flujo de usuarios

```
1. Usuario entra con Google
2. Queda en PENDIENTE_APROBACION (no puede operar)
3. Admin aprueba y asigna rol: PRESTAMISTA | EMISOR | ADMIN
4. Usuario puede operar según su rol
```

El primer admin se crea con `npm run seed` (email: admin@yerbal.com.ar).

---

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor con hot-reload |
| `npm run seed` | Datos iniciales |
| `npm run studio` | Visor visual de la DB |
| `npm run migrate` | Nueva migración |

---

## API

### Auth
- `GET /auth/google` — iniciar login
- `GET /api/me` — usuario actual

### Admin
- `GET /api/admin/usuarios/pendientes` — usuarios a aprobar
- `POST /api/admin/usuarios/:id/aprobar` — `{ rol: "PRESTAMISTA"|"EMISOR"|"ADMIN" }`
- `POST /api/admin/usuarios/:id/rechazar`
- `GET /api/admin/facturas/pendientes`
- `POST /api/admin/facturas/:id/aprobar`
- `POST /api/admin/facturas/:id/rechazar` — `{ motivo: "..." }`
- `GET|PUT /api/admin/config`
- `GET|POST /api/admin/sponsors`

### Facturas
- `GET /api/facturas` — marketplace
- `POST /api/facturas` — publicar (EMISOR)
- `POST /api/facturas/:id/ofertas` — ofertar (PRESTAMISTA)
- `POST /api/ofertas/:id/aceptar` — aceptar oferta (EMISOR)
- `POST /api/ofertas/:id/rechazar` — rechazar oferta (EMISOR)
- `POST /api/ofertas/:id/comprobante` — subir comprobante (PRESTAMISTA)
- `GET /api/mis-operaciones` — operaciones del usuario actual
