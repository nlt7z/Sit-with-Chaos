import type { Metadata } from "next";

import { SideRail } from "@/components/bento/SideRail";
import { CaseHero } from "@/components/CaseHero";
import { Footer } from "@/components/Footer";
import { LoopFilm } from "@/components/LoopFilm";
import { Reveal } from "@/components/Reveal";
import { SiteWindow } from "@/components/SiteWindow";

// O2's own tagline, as the film says it
const TAGLINE = "The AI workforce for electronics manufacturing.";

export const metadata: Metadata = {
  title: "O2 Tech AI · Yuan Fang",
  description: `O2 Tech AI. ${TAGLINE}`,
  alternates: { canonical: "/work/o2" },
};

// O2's website: a recording of the site as it is today (it refuses to be
// framed); the window opens the live site
const WEBSITE = { name: "Website", href: "https://o2tech.ai/", url: "o2tech.ai", poster: "/assets/o2/o2-website-still.jpg", video: "/assets/o2/o2-website.mp4" };

// BOM V2 as a short product film: the landing hero, then the signed-in
// product on test1 (scripts/o2/bom-film)
const BOM_FILM = { src: "/assets/o2/o2-bom-film.mp4", poster: "/assets/o2/o2-bom-film-still.jpg", href: "https://bom.o2tech.ai/welcome" };

// side by side under them; names are the products' own. BesTek, CRM and ERP
// are left out for now (their stills and films are kept in public/assets/o2/live).
const PRODUCTS = [
  { name: "OHub", href: "https://o-hub.ai/", url: "o-hub.ai", poster: "/assets/o2/live/ohub-still.jpg", video: "/assets/o2/live/ohub.mp4" },
  { name: "PCB DFM Workbench", href: "https://dfm.ui.o2tech.ai/#/", url: "dfm.ui.o2tech.ai", poster: "/assets/o2/live/dfm-still.jpg", video: "/assets/o2/live/dfm.mp4" },
];

/**
 * /work/o2 — the product film (original quality, with sound) in the dark hero,
 * then O2's website as a full-width recorded window, BOM V2 as a product
 * film, and OHub and the DFM workbench side by side. No narrative copy on purpose.
 */
export default function O2CaseStudyPage() {
  return (
    <div className="min-h-screen bg-white">
      <SideRail active="work" tone="auto" />
      <CaseHero logo="/assets/logos/o2.svg" company="O2 Tech AI" kicker="Product Designer · 2026" title={TAGLINE}>
        <div className="overflow-hidden rounded-[14px] bg-black ring-1 ring-white/10">
          <video
            src="/assets/o2/o2-full-film-v8.mp4"
            poster="/assets/o2/o2-full-film-v8-still.jpg"
            controls
            playsInline
            preload="metadata"
            aria-label="O2 Tech AI product film"
            className="aspect-video h-auto w-full bg-black object-cover"
          />
        </div>
      </CaseHero>

      <main className="mx-auto max-w-content px-6 pb-24 md:px-[84px] md:pb-32">
        <section id="products" className="scroll-mt-28 pt-16 md:pt-24">
          <Reveal>
            <p className="text-[13px] font-medium tracking-[-0.005em] text-textSecondary">Live products</p>
          </Reveal>
          <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-8">
            <Reveal className="lg:col-span-2">
              <SiteWindow href={WEBSITE.href} url={WEBSITE.url} label={WEBSITE.name} poster={WEBSITE.poster} video={WEBSITE.video} />
              <p className="mt-4 font-display text-[1.2rem] font-normal leading-snug text-textPrimary">{WEBSITE.name}</p>
            </Reveal>
            <Reveal delay={0.06} className="lg:col-span-2">
              <a href={BOM_FILM.href} target="_blank" rel="noopener noreferrer" aria-label="Open bom.o2tech.ai in a new tab" className="block rounded-[22px] focus:outline-none focus-visible:ring-2 focus-visible:ring-textPrimary focus-visible:ring-offset-2">
                <LoopFilm src={BOM_FILM.src} poster={BOM_FILM.poster} label="BOM V2 product film" className="aspect-video rounded-[22px] bg-[#0b0b0c]" />
              </a>
              <p className="mt-4 font-display text-[1.2rem] font-normal leading-snug text-textPrimary">BOM V2</p>
            </Reveal>
            {PRODUCTS.map((p, i) => (
              <Reveal key={p.href} delay={(i + 1) * 0.06}>
                <SiteWindow href={p.href} url={p.url} label={p.name} poster={p.poster} video={p.video} />
                <p className="mt-4 font-display text-[1.2rem] font-normal leading-snug text-textPrimary">{p.name}</p>
              </Reveal>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
