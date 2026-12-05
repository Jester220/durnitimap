import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const FEATURES = [
  {
    eyebrow: "Know before you go",
    title: "Official service information",
    description: "Find office locations, published fees, required documents, and processing times.",
    to: "/offices",
    label: "Browse public offices",
    icon: "M4 20h16M6 20V8l6-4 6 4v12M9 20v-6h6v6M9 9h.01M15 9h.01",
  },
  {
    eyebrow: "Compare with care",
    title: "Official and reported, side by side",
    description: "Explore approved community experiences alongside official service information.",
    to: "/compare",
    label: "Explore comparisons",
    icon: "M4 19V5m0 14h16M8 15V9m4 6V5m4 10v-4",
  },
  {
    eyebrow: "See the bigger picture",
    title: "A map of public services",
    description: "Explore public offices across Bangladesh and the available approved report data.",
    to: "/map",
    label: "Open the office map",
    icon: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-3v15m6-12v15",
  },
];

export default function Home() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();
    const text = q.trim();
    navigate(text ? `/offices?q=${encodeURIComponent(text)}` : "/offices");
  }

  return (
    <div className="space-y-16 pb-8">
      <section className="hero-shell px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        <div className="hero-grid pointer-events-none absolute inset-0 -z-10" />
        <div className="pointer-events-none absolute -right-20 -top-32 -z-10 h-96 w-96 rounded-full border border-white/[0.08] sm:right-0">
          <div className="hero-orbit absolute inset-8 rounded-full border border-emerald-200/10">
            <div className="absolute right-8 top-10 h-3 w-3 rounded-full bg-emerald-300/80 shadow-[0_0_22px_rgba(110,231,183,0.65)]" />
          </div>
          <div className="absolute inset-20 rounded-full border border-white/[0.07]" />
        </div>

        <div className="relative grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="max-w-2xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-100/20 bg-white/[0.07] px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-100">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
              জানুন, জানান · A clearer view of public services
            </p>
            <h1 className="max-w-2xl font-display text-4xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
              Know what public services should cost.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-emerald-50/80 sm:text-lg">
              Find official fees and requirements, then understand how they compare with
              approved experiences shared by people across Bangladesh.
            </p>

            <form onSubmit={handleSearch} className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-white/15 bg-white/[0.08] p-2 backdrop-blur-md sm:flex-row">
              <label className="sr-only" htmlFor="office-search">Search public offices and services</label>
              <input
                id="office-search"
                className="min-w-0 flex-1 rounded-xl border border-transparent bg-white px-4 py-3 text-ink shadow-none placeholder:text-stone-500 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/15"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search an office, service, or area"
                maxLength={100}
              />
              <button className="btn btn-primary min-h-12 px-6" type="submit">
                Find services
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-emerald-50/75">
              <span className="inline-flex items-center gap-2">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-emerald-300">
                  <path d="m5 10 3 3 7-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.4" />
                </svg>
                Official information clearly marked
              </span>
              <span className="inline-flex items-center gap-2">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 text-emerald-300">
                  <path d="M10 17s6-3.4 6-8V5l-6-2-6 2v4c0 4.6 6 8 6 8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                  <path d="m7.5 9.5 1.7 1.7 3.4-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Reports shared without public identity
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute -inset-5 rounded-[2rem] bg-emerald-300/10 blur-2xl" />
            <div className="hero-panel relative">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="text-sm font-semibold text-white">One clear place to start</p>
                  <p className="mt-0.5 text-xs text-emerald-50/60">Official details and community context</p>
                </div>
                <span className="rounded-full border border-emerald-200/20 bg-emerald-200/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-100">DurnitiMap</span>
              </div>
              <div className="space-y-3 pt-4">
                <div className="rounded-xl border border-white/10 bg-[#09251f]/55 p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-200/10 text-emerald-200">
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                        <path d="M4 20h16M6 20V8l6-4 6 4v12M9 20v-6h6v6M9 9h.01M15 9h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">Public office directory</p>
                      <p className="text-xs text-emerald-50/60">Locations · services · requirements</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
                    <span className="badge-official !border-emerald-100/15 !bg-emerald-100/10 !text-emerald-100">Official</span>
                    <p className="mt-3 text-sm font-semibold text-white">Published details</p>
                    <p className="mt-1 text-xs leading-5 text-emerald-50/60">Fees and process information</p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
                    <span className="badge-reported !border-amber-100/15 !bg-amber-100/10 !text-amber-100">Community</span>
                    <p className="mt-3 text-sm font-semibold text-white">Shared experience</p>
                    <p className="mt-1 text-xs leading-5 text-emerald-50/60">Personal reports, clearly labeled</p>
                  </div>
                </div>
                <p className="flex items-start gap-2 px-1 pt-1 text-xs leading-5 text-emerald-50/60">
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="mt-0.5 h-4 w-4 shrink-0 text-amber-200">
                    <path d="M10 2.5 18 17H2L10 2.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                    <path d="M10 7v4m0 2.5h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  Community reports reflect personal experiences and are not verified facts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="explore-title">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="section-eyebrow">Explore DurnitiMap</p>
            <h2 id="explore-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-forest sm:text-3xl">
              Public services, made easier to understand
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-stone-600">
            Start with official service information, or explore the broader picture through community data.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feature) => (
            <Link key={feature.to} to={feature.to} className="card group flex h-full flex-col no-underline hover:-translate-y-1">
              <span className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-forest-soft text-forest transition-colors group-hover:bg-forest group-hover:text-white">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                  <path d={feature.icon} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="section-eyebrow !text-[10px]">{feature.eyebrow}</p>
              <h3 className="mt-2 font-display text-lg font-bold text-ink">{feature.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-stone-600">{feature.description}</p>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-forest">
                {feature.label}
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4 transition-transform group-hover:translate-x-1">
                  <path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="flex flex-col justify-between gap-5 rounded-2xl border border-forest/10 bg-white/70 p-6 shadow-sm sm:flex-row sm:items-center sm:px-8">
        <div>
          <p className="section-eyebrow">Built for clarity</p>
          <h2 className="mt-1 font-display text-xl font-bold text-forest">Separate what is official from what is reported.</h2>
          <p className="mt-1 text-sm text-stone-600">Every perspective has context, so you can make better-informed decisions.</p>
        </div>
        <Link to="/community-reports" className="btn btn-light shrink-0">Read community reports</Link>
      </section>
    </div>
  );
}
