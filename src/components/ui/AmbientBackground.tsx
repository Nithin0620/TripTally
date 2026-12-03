"use client";

import React from "react";

export default function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Subtle Sunset Peach & Mauve Ambient Glows */}
      <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-gradient-to-tr from-[#f39419]/10 via-[#f7d9c6]/20 to-transparent blur-[120px]" />
      <div className="absolute top-1/3 -right-40 h-[560px] w-[560px] rounded-full bg-gradient-to-bl from-[#54404a]/8 via-[#f7d9c6]/15 to-transparent blur-[140px]" />
      <div className="absolute -bottom-40 left-1/3 h-[580px] w-[580px] rounded-full bg-gradient-to-t from-[#f7c325]/10 via-[#fbe7da]/20 to-transparent blur-[150px]" />
    </div>
  );
}
