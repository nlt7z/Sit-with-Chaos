/**
 * The earlier Lab work (prototypes, sites, a game, art), as tiles for the Lab
 * wall. `w` × `h` is the picture's shape; `film` plays while the tile is
 * pointed at. The same entries, one card at a time, are /vibe-coding/archive.
 */
export type Work = {
  title: string;
  /** when it was made, as the tile shows it */
  when: string;
  href?: string;
  poster: string;
  film?: string;
  w: number;
  h: number;
  /** the picture is a long capture: show its top */
  top?: boolean;
};

// prototypes, sites and the game, newest first
export const WORKS: Work[] = [
  { title: "tiktok shared feed", when: "Jun 2026", href: "/work/tiktok", poster: "/assets/work/posters/tiktok.webp", film: "/assets/TikTok/showcase.mp4", w: 1600, h: 900 },
  { title: "design agency website", when: "May 2026", href: "https://qbix.space", poster: "/assets/work/qbix-fullpage.webp", w: 960, h: 600, top: true },
  { title: "portfolio rebrand", when: "May 2026", href: "https://hancao.space", poster: "/assets/lab/posters/hancao.webp", w: 1440, h: 900 },
  { title: "auction × gacha mobile game", when: "May 2026", poster: "/assets/lab/posters/bidking.webp", film: "/assets/app-design/bidking.mp4", w: 1280, h: 590 },
  { title: "digital fortune cabinet", when: "Apr 2026", href: "/code/playground/omikuji", poster: "/assets/lab/posters/omikuji.webp", w: 1280, h: 860 },
  { title: "ai romance character chat", when: "Dec 2025", href: "/work/ai-character", poster: "/assets/lab/posters/romance.webp", w: 1280, h: 860 },
  { title: "gacha portfolio navigation", when: "Oct 2025", href: "/code/playground/gacha", poster: "/assets/lab/posters/gacha.webp", w: 1280, h: 860 },
  { title: "ai therapy companion", when: "Sep 2025", href: "/work/ai-character/prototype-psych", poster: "/assets/lab/posters/therapy.webp", w: 1280, h: 860 },
  { title: "ai astrology character", when: "Aug 2025", href: "/work/ai-character/prototype-astro", poster: "/assets/lab/posters/astrology.webp", w: 1280, h: 860 },
  { title: "tts reading workflow", when: "May 2025", poster: "/assets/lab/tts-workflow-1280.jpg", w: 1280, h: 720 },
];

// the art practice, at the very end of the wall
export const ART: Work[] = [
  { title: "echo of ruins", when: "Art", poster: "/assets/lab/art/echo.jpg", w: 1800, h: 1012 },
  { title: "suo memory", when: "Art", poster: "/assets/lab/art/suo-memory-poster.jpg", film: "/assets/lab/art/suo-memory.mp4", w: 1280, h: 720 },
  { title: "print on texture", when: "Art", poster: "/assets/lab/art/hang.jpg", w: 1170, h: 658 },
  { title: "substance", when: "Art", poster: "/assets/lab/art/ice.jpg", w: 1500, h: 844 },
  { title: "new york fashion week build", when: "Art", poster: "/assets/lab/art/nyfw.jpg", w: 1637, h: 500 },
  { title: "mixed media: acrylic painting, transfer print", when: "Art", poster: "/assets/lab/art/print.jpg", w: 1800, h: 526 },
  { title: "mixed media: pencil, charcoal, acrylic, watercolor", when: "Art", poster: "/assets/lab/art/sketch1.jpg", w: 1302, h: 500 },
];
