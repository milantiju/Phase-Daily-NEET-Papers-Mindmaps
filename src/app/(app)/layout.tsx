import Link from "next/link";

const NAV_ITEMS = [
  { href: "/today", label: "Daily Paper", mobileLabel: "DAILY PAPER" },
  { href: "/crux", label: "Crux Sheets (PDF)", mobileLabel: "CRUX SHEETS" },
  { href: "/analytics", label: "Streaks & Analytics", mobileLabel: "STREAKS" },
  { href: "/settings", label: "Settings", mobileLabel: "SETTINGS" },
] as const;

export default function AppShellLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#FAF6EE] text-[#1A1A1A] md:max-w-6xl">
      {/* Desktop / Laptop Top Editorial Header */}
      <header className="hidden border-b border-[#1A1A1A] bg-[#FDFBF7] md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link href="/today" className="flex flex-col">
            <span className="font-serif text-xl font-bold tracking-tight text-[#1A1A1A]">
              ✒ NEET Daily
            </span>
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#524E46]">
              TARGET: NEET (UG) · EDITORIAL NOTEBOOK EDITION
            </span>
          </Link>

          <nav aria-label="Primary top navigation" className="flex items-center gap-1.5">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-[44px] items-center rounded-md border border-transparent px-3 font-mono text-xs font-semibold text-[#1A1A1A] hover:border-[#1A1A1A] hover:bg-[#FEF08A]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <span className="rounded-full border border-[#1A1A1A] bg-[#FEF08A] px-3 py-1 font-mono text-xs font-bold text-[#1A1A1A]">
              🔥 DAILY STREAK
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 pb-24 pt-4 md:px-6 md:pb-10 md:pt-6">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Primary bottom navigation"
        className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-md -translate-x-1/2 grid-cols-4 border-t border-[#1A1A1A] bg-[#FDFBF7] md:hidden"
      >
        {NAV_ITEMS.map((item, idx) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex min-h-[48px] items-center justify-center px-1 text-center font-mono text-[10px] font-bold tracking-tight text-[#1A1A1A] hover:bg-[#FEF08A] ${
              idx > 0 ? "border-l border-[#1A1A1A]" : ""
            }`}
          >
            {item.mobileLabel}
          </Link>
        ))}
      </nav>
    </div>
  );
}
