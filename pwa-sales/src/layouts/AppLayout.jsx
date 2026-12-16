import { Outlet } from "react-router-dom";
import { useState } from "react";
import SideMenu from "../components/SideMenu";
import BottomNav from "../components/BottomNav";

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh bg-gray-100 pb-[calc(4rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-50 flex min-h-14 items-center bg-white px-3 py-2 shadow sm:px-4">
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="បើកម៉ឺនុយ"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-800 hover:bg-slate-100 active:bg-slate-200"
        >
          <svg
            xmlns="http://w3.org"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-7 w-7"
          >
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <h1 className="ml-2 font-semibold text-slate-800">គ្រប់គ្រងការលក់</h1>
      </header>

      <SideMenu isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

      <main className="mx-auto w-full max-w-7xl px-3 py-3 sm:px-4 sm:py-4">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
}
