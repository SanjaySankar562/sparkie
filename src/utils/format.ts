export function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export function formatINR(n: number): string {
  return inr.format(Math.round(n));
}

export function formatRange([lo, hi]: readonly [number, number], fmt: (n: number) => string = formatINR): string {
  return lo === hi ? fmt(lo) : `${fmt(lo)}–${fmt(hi)}`;
}

const languageNames = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' });
  } catch {
    return null;
  }
})();

export function languageName(code?: string): string | undefined {
  if (!code) return undefined;
  try {
    return languageNames?.of(code) ?? code;
  } catch {
    return code;
  }
}
