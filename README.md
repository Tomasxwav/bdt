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

1. Sube el repo a GitHub e impórtalo en Vercel.
2. En el proyecto de Vercel → **Storage → Create Database → Neon**
   (Vercel Marketplace). Conéctala a todos los entornos: esto crea
   `DATABASE_URL` y `DATABASE_URL_UNPOOLED`.
3. En **Settings → Environment Variables** agrega `BETTER_AUTH_SECRET`
   (uno nuevo, distinto al local), `BETTER_AUTH_URL` (tu dominio de producción),
   `ADMIN_EMAIL`, `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.
4. En Google Cloud agrega el dominio de producción a los orígenes y
   `https://TU-DOMINIO/api/auth/callback/google` a los URI de redirección.
5. En **Settings → Build and Deployment → Build Command** pon
   `prisma migrate deploy && next build`, para que cada deploy aplique las
   migraciones pendientes en Neon antes de compilar.
6. Deploy.

## Estructura

```
app/
  admin/login/          login con Google
  admin/(panel)/        panel protegido (dashboard, deudores… )
  d/[token]/            vista del deudor (fase 3)
  api/auth/[...all]/    endpoints de Better Auth
components/
  ui/                   shadcn
  brand/                logo y piezas de marca
lib/
  finance/              lógica financiera pura + tests
  auth/                 Better Auth, requireAdmin
  db.ts                 Prisma (Neon en prod, pg en local)
  rate-limit.ts         rate limit en Postgres (para el PIN)
prisma/                 schema, migraciones, seed
proxy.ts                redirección optimista de /admin
```
