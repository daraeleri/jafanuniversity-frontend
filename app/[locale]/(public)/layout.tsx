import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("common");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-primary-100 bg-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <Link href={`/${locale}`} className="font-heading text-xl font-bold text-primary">
            {t("appName")}
          </Link>
          <div className="flex items-center gap-6">
            <Link
              href={`/${locale}/programs`}
              className="font-body text-sm text-ink transition-colors hover:text-primary"
            >
              {t("programs")}
            </Link>
            <Link
              href={`/${locale}/apply`}
              className="font-body text-sm text-ink transition-colors hover:text-primary"
            >
              {t("apply")}
            </Link>
            <Link
              href={`/${locale}/verify`}
              className="font-body text-sm text-ink transition-colors hover:text-primary"
            >
              {t("verify")}
            </Link>
          </div>
        </nav>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-primary-100 bg-primary-950 text-white">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <p className="font-body text-sm">
            © {new Date().getFullYear()} {t("appName")}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
