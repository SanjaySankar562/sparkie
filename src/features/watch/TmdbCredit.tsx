/** TMDB's required attribution: its logo (smaller than Sparkie's own) and the notice text from its API terms. */
export function TmdbCredit() {
  return (
    <div className="flex items-start gap-3 text-xs text-subtle">
      <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" className="mt-0.5 shrink-0">
        <img src="/tmdb-logo.svg" alt="TMDB" width={82} height={11} className="h-[11px] w-auto" />
      </a>
      <p>
        Movie and series data and ratings from TMDB. This app uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
        Streaming availability data by JustWatch.
      </p>
    </div>
  );
}
