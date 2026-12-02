"use client";

import { SideRail } from "@/components/bento/SideRail";

import { VibeCodingPageContent } from "../VibeCodingPageContent";

/** The Lab feed as it was before the Qbix Motion wall: prototypes and art,
 *  one card at a time. Not linked from the nav. */
export default function VibeCodingArchivePage() {
  return (
    <>
      <SideRail active="lab" />
      <main className="min-h-screen bg-[#0a0b0c] pt-10 md:h-screen md:overflow-hidden md:pt-12">
        <VibeCodingPageContent />
      </main>
    </>
  );
}
