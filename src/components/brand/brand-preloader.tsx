/**
 * First-visit splash, rendered in the server HTML so it is on screen from the very first paint
 * (no flash of content before it appears). A tiny inline script:
 *  - skips it instantly on later page views in the same browser session;
 *  - removes it as soon as the page has actually loaded (min 0.6 s so it doesn't flicker,
 *    max 2.5 s so a slow image or network never holds the shop hostage).
 * State lives in a data attribute on <html>; React never sees the change, so hydration is unaffected.
 * Pure CSS animation — works before any JavaScript bundle has downloaded.
 */
const SCRIPT = `(function(){var d=document.documentElement;try{if(sessionStorage.getItem("foh-preloader-seen")){d.setAttribute("data-preloader","off");return}sessionStorage.setItem("foh-preloader-seen","1")}catch(e){d.setAttribute("data-preloader","off");return}
d.setAttribute("data-preloader","on");var t0=Date.now(),done=false;function hide(){if(done)return;done=true;setTimeout(function(){d.setAttribute("data-preloader","leaving");setTimeout(function(){d.setAttribute("data-preloader","off")},750)},Math.max(0,600-(Date.now()-t0)))}
if(document.readyState==="complete")hide();else window.addEventListener("load",hide);setTimeout(hide,2500)})();`;

export function BrandPreloader() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <noscript>
        <style>{"#foh-preloader{display:none!important}"}</style>
      </noscript>
      <div id="foh-preloader" role="status" aria-live="polite" aria-label="Loading Flavours of Heritage">
        <div className="foh-pl-glow" aria-hidden />
        <div className="relative flex flex-col items-center">
          <div className="foh-pl-logo relative h-28 w-28 overflow-hidden rounded-full bg-cream ring-2 ring-gold/60 sm:h-36 sm:w-36">
            {/* Plain img: must render before Next's image runtime loads. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/brand/logo.png" alt="" width={144} height={144} fetchPriority="high" className="h-full w-full scale-[1.18] object-cover" />
          </div>
          <p className="foh-pl-in mt-6 font-display text-3xl text-cream [animation-delay:.35s] sm:text-4xl">Flavours of Heritage</p>
          <div className="foh-pl-line mt-3 h-px w-40 bg-gradient-to-r from-transparent via-gold to-transparent" />
          <p className="foh-pl-in mt-3 text-[10px] font-semibold uppercase tracking-[0.4em] text-gold-soft [animation-delay:.6s]">Pickles · Podis · Sweets</p>
        </div>
      </div>
    </>
  );
}
