import { getTranslations } from "next-intl/server";
import Link from "next/link";
import Footer from "@/components/footer";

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
    <div>
      <header>
        <nav>
          <Link href={`/${locale}`}>{t("appName")}</Link>
          <div>
            <Link href={`/${locale}/programs`}>{t("programs")}</Link>
            <Link href={`/${locale}/apply`}>{t("apply")}</Link>
            <Link href={`/${locale}/verify`}>{t("verify")}</Link>
          </div>
        </nav>
      </header>

      <main>{children}</main>

      <Footer />
    </div>
  );
}
