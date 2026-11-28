/**
 * Suspense fallback for the lazy-loaded landing (wired in App.tsx by PR4).
 * A pitch-stripes chalk skeleton with pulsing blocks — intentionally no
 * "Cargando..." text: the landing must never show a loading gate (SC-LAND-1).
 */
export function LandingFallback() {
  return (
    <div
      aria-hidden="true"
      className="min-h-screen pitch-stripes flex flex-col items-center justify-center gap-5 px-4"
    >
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 rounded-full bg-chalk/10 animate-pulse" />
        <div className="h-7 w-36 bg-chalk/10 rounded-lg animate-pulse" />
      </div>
      <div className="h-11 w-3/4 max-w-lg bg-chalk/10 rounded-xl animate-pulse" />
      <div className="w-2.5 h-2.5 rounded-full bg-chalk/30" aria-hidden="true" />
      <div className="h-11 w-1/2 max-w-sm bg-chalk/10 rounded-xl animate-pulse" />
      <div className="h-12 w-60 bg-chalk/10 rounded-full animate-pulse" />
    </div>
  );
}