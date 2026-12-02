import { SideRail } from "@/components/bento/SideRail";

import { MotionWall } from "./MotionWall";

/** /vibe-coding (Lab) — work from the Qbix Motion library, as a waterfall.
 *  The earlier Lab feed (prototypes, art) is kept at /vibe-coding/archive. */
export default function VibeCodingPage() {
  return (
    <>
      <SideRail active="lab" />
      <main className="min-h-screen bg-[#0a0b0c]">
        <MotionWall />
      </main>
    </>
  );
}
