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

// O2's landing page refuses to be framed, so its window plays a recording of
// the page, section by section as it snaps (recorded 2026-12-01)
const LANDING = { name: "Landing", href: "https://landing.ui.o2tech.ai/", url: "landing.ui.o2tech.ai", poster: "/assets/o2/o2-landing-still.jpg", video: "/assets/o2/o2-landing.mp4" };

// the working products; names are the products' own. Every window plays a
// recording of the product as it is today (several of them refuse to be
// framed, and a recording never shows a sign-in wall half loaded); the window
// opens the live product. `wide` ones share the first row. BesTek is left out
// for now (its still is kept in public/assets/o2/live).
const PRODUCTS: { name: string; href: string; url: string; poster: string; video: string; wide?: boolean }[] = [
  { name: "BOM V2", href: "https://bom.o2tech.ai/welcome", url: "bom.o2tech.ai", poster: "/assets/o2/live/bom-o2tech-still.jpg", video: "/assets/o2/live/bom-o2tech.mp4", wide: true },
  { name: "OHub", href: "https://net.ui.o2tech.ai/", url: "net.ui.o2tech.ai", poster: "/assets/o2/live/ohub-still.jpg", video: "/assets/o2/live/ohub.mp4", wide: true },
  { name: "PCB DFM Workbench", href: "https://dfm.ui.o2tech.ai/#/", url: "dfm.ui.o2tech.ai", poster: "/assets/o2/live/dfm-still.jpg", video: "/assets/o2/live/dfm.mp4" },
  { name: "CRM", href: "https://crm.ui.o2tech.ai/", url: "crm.ui.o2tech.ai", poster: "/assets/o2/live/crm-still.jpg", video: "/assets/o2/live/crm.mp4" },
  { name: "ERP", href: "https://erp.ui.o2tech.ai/", url: "erp.ui.o2tech.ai", poster: "/assets/o2/live/erp-still.jpg", video: "/assets/o2/live/erp.mp4" },
];

// the claim page ($1,000 of quoting, on us), filmed from the first screen to "Your turn"
const CLAIM = { src: "/assets/o2/o2-claim.mp4", poster: "/assets/o2/o2-claim-still.jpg" };

/**
 * /work/o2 — the product film (original quality, with sound) in the dark hero,
 * then the landing page (full width) and the working products as recorded
 * preview windows, then the claim page's film. No narrative copy on purpose.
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
          <div className="mt-6 grid gap-10 lg:grid-cols-6 lg:gap-8">
            <Reveal className="lg:col-span-6">
              <SiteWindow href={LANDING.href} url={LANDING.url} label={LANDING.name} poster={LANDING.poster} video={LANDING.video} />
              <p className="mt-4 font-display text-[1.2rem] font-normal leading-snug text-textPrimary">{LANDING.name}</p>
            </Reveal>
            {PRODUCTS.map((p, i) => (
              <Reveal key={p.href} delay={(i + 1) * 0.06} className={p.wide ? "lg:col-span-3" : "lg:col-span-2"}>
                <SiteWindow href={p.href} url={p.url} label={p.name} poster={p.poster} video={p.video} />
                <p className="mt-4 font-display text-[1.2rem] font-normal leading-snug text-textPrimary">{p.name}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="claim" className="scroll-mt-28 pt-16 md:pt-24">
          <Reveal>
            <p className="text-[13px] font-medium tracking-[-0.005em] text-textSecondary">Claim page</p>
          </Reveal>
          <Reveal className="mt-6">
            <LoopFilm src={CLAIM.src} poster={CLAIM.poster} label="O2 claim page" className="aspect-[16/10] rounded-[22px] bg-[#0b0b0c]" />
          </Reveal>
        </section>
      </main>
      <Footer />
    </div>
  );
}
