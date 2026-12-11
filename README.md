# BDT · Banco de Tomás

PWA para que quienes le deben dinero a Tomás vean su saldo, su historial de
abonos y planeen cómo pagar. Tomás es el único administrador.

**Stack:** Next.js 16 (App Router, Cache Components) · TypeScript strict ·
Tailwind CSS 4 + shadcn/ui · Prisma 7 + PostgreSQL (Neon) · Better Auth
(Google) · zod · decimal.js · date-fns · Vitest.

## Reglas del proyecto

- El dinero se guarda como **enteros en centavos** (`Int`) y se opera con
  `decimal.js` (`lib/finance/money.ts`). Nunca con floats.
- El saldo **no se guarda**: se calcula a partir de las deudas y los abonos.
- Toda autorización ocurre en el servidor: `requireAdmin()` (`lib/auth/admin.ts`)
  en cada página de `/admin` y en cada Server Action. `proxy.ts` solo hace
  una redirección optimista.
- Solo el correo de `ADMIN_EMAIL` puede iniciar sesión (validado en el login
  de Google y de nuevo en cada lectura de la sesión).

## Desarrollo local

Requisitos: Node 22+ y pnpm 10.

```bash
pnpm install                 # también genera el cliente de Prisma
cp .env.example .env         # y llena las variables (ver abajo)
```

### Base de datos local

Opción rápida, sin Docker: el Postgres local de Prisma.

```bash
pnpm prisma dev -n bdt --detach   # imprime un DATABASE_URL postgres://localhost:…
```

Copia esa URL a `DATABASE_URL` en `.env` y luego:

```bash
pnpm db:migrate              # aplica las migraciones
pnpm db:seed                 # crea un deudor de prueba e imprime su link /d/…
```

También funciona una rama de desarrollo de Neon: pon su URL en `DATABASE_URL`
(la app detecta `*.neon.tech` y usa el driver serverless de Neon).

### Google OAuth

1. [Google Cloud Console](https://console.cloud.google.com/apis/credentials) →
   **Crear credenciales → ID de cliente de OAuth → Aplicación web**.
2. Orígenes autorizados de JavaScript: `http://localhost:3000`.
3. URI de redireccionamiento autorizado:
   `http://localhost:3000/api/auth/callback/google`.
4. Copia el ID y el secreto a `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
5. Pon tu correo de Google en `ADMIN_EMAIL`.

### Correr

```bash
pnpm dev                     # http://localhost:3000
pnpm test                    # Vitest (lógica financiera)
pnpm typecheck
pnpm lint
```

## Deploy en Vercel + Neon

### 1. Proyecto en Vercel
1. En Vercel → **Add New → Project** → importa el repo de GitHub.
   Detecta Next.js y pnpm solo; no cambies el Build Command: Vercel usa el
   script `vercel-build` (`prisma migrate deploy && next build`), que aplica
   las migraciones pendientes antes de compilar.
2. Antes de darle Deploy (o si el primero falla por falta de variables, no pasa
   nada), sigue con la base de datos.

### 2. Base de datos (Neon desde el Marketplace)
1. En el proyecto → **Storage → Create Database → Neon** (plan gratis basta).
2. Conéctala a **Production, Preview y Development**. Esto crea
   `DATABASE_URL` (con pooler, la usa la app) y `DATABASE_URL_UNPOOLED`
   (directa, la usan las migraciones).
3. Recomendado: activa **"Create a branch for each Preview deployment"** para
   que los deploys de prueba migren una copia y no tu base real.

### 3. Variables de entorno (Settings → Environment Variables)
| Variable | Valor |
|---|---|
| `BETTER_AUTH_SECRET` | Uno **nuevo**, distinto al local: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |
| `ADMIN_EMAIL` | Tu correo de Google |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Los mismos del cliente OAuth (o uno nuevo solo para producción) |
| `BETTER_AUTH_URL` | Opcional. Si no la pones, se usa el dominio de producción de Vercel. Ponla si usas dominio propio: `https://tu-dominio.com` |

### 4. Google OAuth
En Google Cloud Console → **Credenciales** → tu cliente OAuth:
- **Orígenes de JavaScript autorizados:** `https://TU-DOMINIO`
- **URI de redirección autorizados:** `https://TU-DOMINIO/api/auth/callback/google`

(Deja también los de `localhost:3000` para seguir desarrollando.)
El login de admin solo funciona en el dominio de producción; los Preview
deployments sirven para ver la vista del deudor, no para entrar al panel.

### 5. Deploy y prueba
1. **Deployments → Redeploy** (para que tome las variables).
2. Entra a `https://TU-DOMINIO/admin`, inicia sesión con Google y crea tus
   deudores reales. **No corras el seed en producción.**
3. Comparte un link por WhatsApp y ábrelo en tu celular: ahora sí se puede
   instalar (Agregar a inicio) porque hay HTTPS.

Cada `git push` a `master` despliega solo; si agregas migraciones, se aplican
en ese deploy.

## PWA

- `app/manifest.ts`: manifiesto general (abre `/admin`).
- `app/d/[token]/manifest.webmanifest`: manifiesto por deudor; el ícono
  instalado abre directo su cuenta.
- `public/sw.js`: service worker. Solo guarda estáticos y `offline.html`;
  **nunca** saldos ni páginas. Se registra solo en producción.
- Íconos en `public/icons`. Si cambias el logo: `pnpm icons`.

## Estructura

```
app/
  admin/login/                 login con Google
  admin/(panel)/               panel protegido (dashboard, deudores, deudas, abonos)
  d/[token]/                   vista del deudor (PIN opcional)
  d/[token]/plan/              planificador de pagos
  d/[token]/manifest.webmanifest   manifiesto PWA por deudor
  api/auth/[...all]/           endpoints de Better Auth
components/
  ui/                          shadcn (Base UI)
  brand/                       logo, montos, barras, estado del plan
  admin/                       formularios y diálogos del panel
  debtor/                      vista del deudor, PIN, planificador, gráfica
  pwa/                         service worker, aviso offline, instalar
lib/
  finance/                     lógica financiera pura + tests (saldos, fechas, plan, mensajes)
  auth/                        Better Auth, requireAdmin, sesión de PIN
  validation/                  esquemas zod compartidos
  db.ts                        Prisma (Neon en prod, pg en local)
  rate-limit.ts                rate limit en Postgres (PIN y planes)
server/
  actions/                     Server Actions (todas validan sesión/token en servidor)
  queries/                     lectura de datos (admin y deudor)
prisma/                        schema, migraciones, seed (solo local)
public/                        íconos, sw.js, offline.html
proxy.ts                       redirección optimista de /admin
```
