import type { Metadata } from "next";

export async function generateMetadata({ params }: LayoutProps<"/d/[token]">): Promise<Metadata> {
  const { token } = await params;
  return {
    // Reemplaza al manifiesto general: instalar desde aquí abre la cuenta del deudor.
    manifest: `/d/${token}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: "BDT", statusBarStyle: "default" },
  };
}

export default function DebtorLayout({ children }: LayoutProps<"/d/[token]">) {
  return children;
}
