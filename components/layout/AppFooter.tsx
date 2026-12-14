import Image from "next/image";
import { FaLock, FaShieldHalved } from "react-icons/fa6";

/** Shared portal footer shown on every page. */
export function AppFooter() {
  return (
    <footer className="mt-auto w-full border-t border-slate-900 bg-[#040e1b] text-slate-400">
      <div className="mx-auto flex max-w-[1920px] flex-col items-center justify-between gap-2 px-3 py-3.5 text-xs sm:flex-row sm:px-4 lg:px-5">
        <div className="flex items-center gap-1.5 text-center font-medium text-slate-300">
          <FaLock className="h-3 w-3 shrink-0 text-sky-400" aria-hidden />
          <span>SECURE • STRUCTURED • CONNECTED • ACTION-ORIENTED</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-300">
          <FaShieldHalved className="h-3 w-3 shrink-0 text-slate-400" aria-hidden />
          <span>For Authorised Police Use Only</span>
        </div>
        <div>© Ramgarh Police | All Rights Reserved</div>
      </div>

      <div className="border-t border-white/5 bg-[#020710] py-2 text-center text-xs">
        <div className="mx-auto flex max-w-[1920px] flex-wrap items-center justify-center gap-2 px-3 sm:px-4 lg:px-5">
          <span className="text-slate-400">Designed &amp; Developed by</span>
          <a
            href="https://digicraft.one"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1.5 rounded px-2 py-0.5 transition hover:bg-white/5"
          >
            <Image
              src="/images/digicraft-logo.png"
              alt="DigiCraft Innovation Pvt. Ltd."
              width={20}
              height={20}
              unoptimized
              className="h-4 w-4 rounded-full object-contain transition group-hover:scale-110"
            />
            <span className="font-semibold text-slate-200 transition group-hover:text-white">
              DigiCraft Innovation Pvt. Ltd.
            </span>
            <span className="text-[11px] text-sky-400 group-hover:underline">(digicraft.one)</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
