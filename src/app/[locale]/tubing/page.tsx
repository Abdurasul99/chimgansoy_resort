import type { Metadata } from "next";
import { DayProductPage } from "@/components/sections/DayProductPage";
import { getDayProduct } from "@/content/day-products";
import { BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { mainNavigation } from "@/content/navigation";
import { getLocaleParam } from "@/lib/content";
import { text } from "@/lib/localize";
import { buildMetadata } from "@/lib/metadata";

type PageProps = { params: Promise<{ locale: string }> };

const product = getDayProduct("tubing")!;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const locale = await getLocaleParam(params);
  return buildMetadata(
    locale,
    {
      title: {
        ru: "Тюбинг в Чимгане: горка 160 м с подъёмником",
        uz: "Çimyonda tyubing: 160 m tepalik va kötargiç",
        en: "Tubing in Chimgan: a 160 m run with a lift",
      },
      description: product.lead,
    },
    "/tubing",
  );
}

export default async function TubingPage({ params }: PageProps) {
  const locale = await getLocaleParam(params);
  return (
    <>
      <BreadcrumbJsonLd
        locale={locale}
        items={[
          { name: text(mainNavigation[0].label, locale), path: "/" },
          { name: text(product.title, locale), path: "/tubing" },
        ]}
      />
      <DayProductPage locale={locale} slug="tubing" />
    </>
  );
}
