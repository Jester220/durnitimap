import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import ChatWidget from "./chat/ChatWidget";

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="page-content flex-1 w-full max-w-7xl mx-auto px-4 py-7 sm:px-6 sm:py-10">
        <Outlet />
      </main>
      <footer className="mt-8 border-t border-white/10 bg-[#102e27] text-paper">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center font-semibold">
            <span>DurnitiMap <span className="font-normal text-emerald-50/65">· Civic transparency</span></span>
          </div>
          <p className="max-w-2xl leading-6 text-emerald-50/70 sm:text-right">
            Official information comes from public offices. Community reports describe personal experiences and are not verified facts.
          </p>
        </div>
      </footer>
      <ChatWidget />
    </div>
  );
}