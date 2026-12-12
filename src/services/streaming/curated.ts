// A small hand-picked list used when TMDB isn't configured (or is unreachable/offline).
// It has NO ratings and NO streaming availability — the UI says so and links to JustWatch.
import { RUNTIME_RANGES, type MediaType, type WatchFilters } from './discover';
import { effectiveGenres, type WatchGenreId } from './genres';

export interface CuratedTitle {
  id: string;
  media: MediaType;
  title: string;
  year: number;
  genres: WatchGenreId[];
  /** ISO 639-1 original language. */
  language: string;
  /** ISO 3166-1 country of origin. */
  country: string;
  /** Approximate movie runtime in minutes. */
  runtime?: number;
  description: string;
}

type Row = [id: string, media: MediaType, title: string, year: number, genres: WatchGenreId[], language: string, country: string, runtime: number | null, description: string];

const ROWS: Row[] = [
  // Indian films
  ['c-3-idiots', 'movie', '3 Idiots', 2009, ['comedy', 'drama'], 'hi', 'IN', 170, 'Three engineering students take on a rigid education system — funny, warm and quietly sharp.'],
  ['c-dangal', 'movie', 'Dangal', 2016, ['drama', 'family'], 'hi', 'IN', 161, 'A former wrestler trains his daughters to compete against all odds. Based on a true story.'],
  ['c-lagaan', 'movie', 'Lagaan', 2001, ['drama'], 'hi', 'IN', 224, 'Villagers in colonial India stake everything on a cricket match against their rulers.'],
  ['c-znmd', 'movie', 'Zindagi Na Milegi Dobara', 2011, ['comedy', 'drama'], 'hi', 'IN', 155, 'Three friends on a road trip across Spain face their fears before one of them marries.'],
  ['c-andhadhun', 'movie', 'Andhadhun', 2018, ['thriller', 'mystery'], 'hi', 'IN', 139, 'A pianist who poses as blind witnesses something he should not have — twisty and darkly comic.'],
  ['c-drishyam', 'movie', 'Drishyam', 2013, ['thriller', 'drama'], 'ml', 'IN', 160, 'A cable-TV operator goes to extraordinary lengths to protect his family from a police investigation.'],
  ['c-baahubali', 'movie', 'Baahubali: The Beginning', 2015, ['action', 'fantasy'], 'te', 'IN', 159, 'A young man discovers his royal lineage in a sweeping, larger-than-life epic.'],
  ['c-rrr', 'movie', 'RRR', 2022, ['action', 'drama'], 'te', 'IN', 187, 'Two revolutionaries form an unlikely friendship in 1920s India — explosive spectacle.'],
  ['c-vikram-vedha', 'movie', 'Vikram Vedha', 2017, ['action', 'thriller'], 'ta', 'IN', 147, 'A cop hunting a gangster is drawn into a series of moral puzzles told by his target.'],
  ['c-kumbalangi', 'movie', 'Kumbalangi Nights', 2019, ['drama', 'comedy'], 'ml', 'IN', 135, 'Four estranged brothers in a fishing village slowly learn to be a family.'],
  ['c-super-deluxe', 'movie', 'Super Deluxe', 2019, ['drama', 'comedy'], 'ta', 'IN', 176, 'Interlinked stories unfold over one strange day in Chennai.'],
  ['c-kantara', 'movie', 'Kantara', 2022, ['action', 'drama'], 'kn', 'IN', 150, 'A village rebel clashes with a forest officer amid folklore and ritual in coastal Karnataka.'],
  ['c-taare-zameen-par', 'movie', 'Taare Zameen Par', 2007, ['drama', 'family'], 'hi', 'IN', 165, 'An art teacher sees what everyone else misses in a struggling young student.'],
  ['c-queen', 'movie', 'Queen', 2014, ['comedy', 'drama'], 'hi', 'IN', 146, 'Jilted days before her wedding, a young woman goes on her honeymoon alone.'],
  ['c-premam', 'movie', 'Premam', 2015, ['romance', 'comedy'], 'ml', 'IN', 156, 'One man, three loves, across school, college and adulthood.'],
  ['c-96', 'movie', '96', 2018, ['romance', 'drama'], 'ta', 'IN', 158, 'Two school sweethearts meet again after twenty-two years — one long, tender night.'],
  ['c-jai-bhim', 'movie', 'Jai Bhim', 2021, ['drama'], 'ta', 'IN', 164, 'A lawyer fights for a tribal woman whose husband vanished in police custody.'],
  ['c-tumbbad', 'movie', 'Tumbbad', 2018, ['horror', 'fantasy'], 'hi', 'IN', 104, 'Greed and a cursed treasure haunt three generations in a rain-soaked village.'],
  ['c-stree', 'movie', 'Stree', 2018, ['comedy', 'horror'], 'hi', 'IN', 128, 'A small town is terrorised by a spirit who abducts men at night — a horror-comedy.'],
  ['c-bhool-bhulaiyaa', 'movie', 'Bhool Bhulaiyaa', 2007, ['comedy', 'horror', 'mystery'], 'hi', 'IN', 159, 'A psychiatrist investigates strange events in an old haveli.'],
  // International films
  ['c-inception', 'movie', 'Inception', 2010, ['action', 'scifi', 'thriller'], 'en', 'US', 148, 'A thief who steals secrets through dreams is hired to plant an idea instead.'],
  ['c-interstellar', 'movie', 'Interstellar', 2014, ['scifi', 'drama'], 'en', 'US', 169, 'Astronauts travel through a wormhole to find humanity a new home.'],
  ['c-spirited-away', 'movie', 'Spirited Away', 2001, ['animation', 'fantasy', 'family'], 'ja', 'JP', 125, 'A girl trapped in a world of spirits works in a bathhouse to save her parents.'],
  ['c-your-name', 'movie', 'Your Name', 2016, ['animation', 'romance', 'fantasy'], 'ja', 'JP', 106, 'Two teenagers who have never met begin waking up in each other’s bodies.'],
  ['c-parasite', 'movie', 'Parasite', 2019, ['thriller', 'drama', 'comedy'], 'ko', 'KR', 132, 'A poor family schemes its way into a wealthy household, with unexpected results.'],
  ['c-paddington-2', 'movie', 'Paddington 2', 2017, ['family', 'comedy'], 'en', 'GB', 103, 'A polite bear is framed for theft and wins over a prison — pure comfort viewing.'],
  ['c-grand-budapest', 'movie', 'The Grand Budapest Hotel', 2014, ['comedy'], 'en', 'US', 100, 'A legendary concierge and his lobby boy are caught up in a stolen-painting caper.'],
  ['c-coco', 'movie', 'Coco', 2017, ['animation', 'family', 'fantasy'], 'en', 'US', 105, 'A boy who dreams of music finds himself in the Land of the Dead.'],
  ['c-get-out', 'movie', 'Get Out', 2017, ['horror', 'thriller', 'mystery'], 'en', 'US', 104, 'A weekend visit to his girlfriend’s family turns into a nightmare.'],
  ['c-knives-out', 'movie', 'Knives Out', 2019, ['mystery', 'comedy'], 'en', 'US', 130, 'A detective untangles a wealthy family’s lies after the patriarch’s death.'],
  ['c-la-la-land', 'movie', 'La La Land', 2016, ['romance', 'drama'], 'en', 'US', 128, 'A jazz pianist and an aspiring actress fall in love while chasing their dreams in LA.'],
  ['c-mad-max', 'movie', 'Mad Max: Fury Road', 2015, ['action', 'scifi'], 'en', 'AU', 120, 'A relentless desert chase across a post-apocalyptic wasteland.'],
  ['c-social-dilemma', 'movie', 'The Social Dilemma', 2020, ['documentary'], 'en', 'US', 94, 'Tech insiders explain how social media is designed to hold attention.'],
  ['c-octopus-teacher', 'movie', 'My Octopus Teacher', 2020, ['documentary'], 'en', 'ZA', 85, 'A filmmaker forms a bond with an octopus in a South African kelp forest.'],
  ['c-free-solo', 'movie', 'Free Solo', 2018, ['documentary'], 'en', 'US', 100, 'A climber attempts El Capitan without ropes.'],
  // Series
  ['c-panchayat', 'tv', 'Panchayat', 2020, ['comedy', 'drama'], 'hi', 'IN', null, 'An engineering graduate takes a job as secretary of a remote village council.'],
  ['c-scam-1992', 'tv', 'Scam 1992', 2020, ['drama'], 'hi', 'IN', null, 'The rise and fall of stockbroker Harshad Mehta.'],
  ['c-kota-factory', 'tv', 'Kota Factory', 2019, ['drama', 'comedy'], 'hi', 'IN', null, 'Students in India’s coaching capital prepare for entrance exams.'],
  ['c-family-man', 'tv', 'The Family Man', 2019, ['action', 'thriller'], 'hi', 'IN', null, 'A middle-class man secretly works for an intelligence agency.'],
  ['c-breaking-bad', 'tv', 'Breaking Bad', 2008, ['drama', 'thriller'], 'en', 'US', null, 'A chemistry teacher turns to making drugs after a cancer diagnosis.'],
  ['c-stranger-things', 'tv', 'Stranger Things', 2016, ['scifi', 'horror', 'drama'], 'en', 'US', null, 'Kids in a small town face secret experiments and a monstrous other world.'],
  ['c-the-office', 'tv', 'The Office', 2005, ['comedy'], 'en', 'US', null, 'A mockumentary about the everyday absurdity of a paper company’s office.'],
  ['c-planet-earth-2', 'tv', 'Planet Earth II', 2016, ['documentary'], 'en', 'GB', null, 'Stunning wildlife filmmaking across islands, mountains, jungles and cities.'],
  ['c-attack-on-titan', 'tv', 'Attack on Titan', 2013, ['animation', 'action'], 'ja', 'JP', null, 'Humanity fights for survival behind walls against giant man-eaters.'],
  ['c-death-note', 'tv', 'Death Note', 2006, ['animation', 'mystery', 'thriller'], 'ja', 'JP', null, 'A student finds a notebook that kills anyone whose name is written in it.'],
  ['c-squid-game', 'tv', 'Squid Game', 2021, ['thriller', 'drama'], 'ko', 'KR', null, 'Debt-ridden contestants play deadly children’s games for a huge prize.'],
  ['c-crash-landing', 'tv', 'Crash Landing on You', 2019, ['romance', 'comedy'], 'ko', 'KR', null, 'A South Korean heiress paraglides into North Korea and into an officer’s life.'],
  ['c-sherlock', 'tv', 'Sherlock', 2010, ['mystery', 'thriller'], 'en', 'GB', null, 'A modern-day Sherlock Holmes solves crimes in London.'],
  ['c-ted-lasso', 'tv', 'Ted Lasso', 2020, ['comedy', 'drama'], 'en', 'US', null, 'An American football coach is hired to manage an English football club.'],
  ['c-dark', 'tv', 'Dark', 2017, ['scifi', 'mystery', 'thriller'], 'de', 'DE', null, 'A child’s disappearance exposes time-travel secrets in a German town.'],
];

export const CURATED_TITLES: CuratedTitle[] = ROWS.map(([id, media, title, year, genres, language, country, runtime, description]) => ({
  id,
  media,
  title,
  year,
  genres,
  language,
  country,
  ...(runtime !== null ? { runtime } : {}),
  description,
}));

export function isAnime(t: CuratedTitle): boolean {
  return t.language === 'ja' && t.genres.includes('animation');
}

/**
 * Filter the curated list. Platform, age-rating and minimum-rating filters can't be applied
 * (this list has no such data) — callers should tell the user.
 */
export function filterCurated(titles: readonly CuratedTitle[], f: WatchFilters, excludedGenres: readonly string[] = []): CuratedTitle[] {
  const wanted = f.type === 'anime' || f.type === 'documentary' ? [] : effectiveGenres(f.genres, f.mood);
  return titles.filter((t) => {
    if (f.type === 'movie' && t.media !== 'movie') return false;
    if (f.type === 'tv' && t.media !== 'tv') return false;
    if (f.type === 'anime' && !isAnime(t)) return false;
    if (f.type === 'documentary' && !t.genres.includes('documentary')) return false;
    if (wanted.length && !t.genres.some((g) => wanted.includes(g))) return false;
    if (excludedGenres.length && t.genres.some((g) => excludedGenres.includes(g))) return false;
    if (f.language && t.language !== f.language) return false;
    if (f.originCountry && t.country !== f.originCountry) return false;
    if (f.yearFrom !== null && t.year < f.yearFrom) return false;
    if (f.yearTo !== null && t.year > f.yearTo) return false;
    if (f.runtime !== 'any' && t.media === 'movie' && t.runtime !== undefined) {
      const [lo, hi] = RUNTIME_RANGES.movie[f.runtime];
      if ((lo !== null && t.runtime < lo) || (hi !== null && t.runtime > hi)) return false;
    }
    return true;
  });
}
