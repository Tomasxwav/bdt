import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import { isAdminEmail } from "./admin-email";

export const auth = betterAuth({
  appName: "BDT",
  database: prismaAdapter(db, { provider: "postgresql" }),
  // Solo Google. Sin email/contraseña.
  emailAndPassword: { enabled: false },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      prompt: "select_account",
    },
  },
  user: {
    // Se llama al crear el usuario, al ligar una cuenta y en cada inicio de
    // sesión con Google (con el email fresco del proveedor).
    validateUserInfo: ({ user }) => {
      if (!isAdminEmail(user.email)) {
        return {
          error: "not_admin",
          errorDescription: "Esta bóveda solo la abre Tomás.",
        };
      }
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 días
    updateAge: 60 * 60 * 24, // renueva una vez al día
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
  },
  plugins: [nextCookies()],
});
