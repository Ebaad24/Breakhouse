import Image from "next/image";

export function Header() {
  return (
    <header className="rounded-[1.6rem] border border-white/8 bg-white/[0.04] px-5 py-3 shadow-[0_14px_40px_rgba(0,0,0,0.2)] backdrop-blur-sm sm:px-6 sm:py-3.5">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#f8f4ea] sm:text-[2rem]">
          BreakHouse Billiards
        </h1>
        <Image
          src="/logo.png"
          alt="BreakHouse Billiards logo"
          width={54}
          height={54}
          className="h-[54px] w-[54px] shrink-0 object-contain"
          priority
        />
      </div>
    </header>
  );
}