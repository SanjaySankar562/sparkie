import { useEffect, useState } from 'react';
import { useWikiImage } from '@/hooks/useWikiImage';
import { cn } from '@/utils/cn';

interface DishImageProps {
  name: string;
  emoji: string;
  wiki?: string;
  className?: string;
  /** Show the "Photo: Wikipedia" credit link. */
  credit?: boolean;
}

/**
 * A representative photo from the dish's Wikipedia article (freely licensed), falling back to an
 * emoji tile when there is no photo or we're offline and it isn't cached.
 */
export function DishImage({ name, emoji, wiki, className, credit = true }: DishImageProps) {
  const { image } = useWikiImage(wiki);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [image?.src]);

  const showPhoto = image && !failed;
  return (
    <figure className={cn('relative isolate overflow-hidden bg-accent-soft', className)}>
      {/* The emoji fades out while the photo fades in, so the two cross-fade instead of stacking. */}
      <div className={cn('absolute inset-0 grid place-items-center transition-opacity duration-500', showPhoto && loaded && 'opacity-0')} aria-hidden={showPhoto && loaded ? true : undefined}>
        <span className="text-[clamp(2.5rem,30cqw,5rem)] drop-shadow-sm" role="img" aria-label={showPhoto && loaded ? undefined : name}>
          {emoji}
        </span>
      </div>
      {showPhoto && (
        <img
          src={image.src}
          crossOrigin="anonymous"
          alt={`${name} (representative photo)`}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cn('relative size-full object-cover transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}
        />
      )}
      {credit && showPhoto && loaded && (
        <figcaption className="absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
          <a href={image.filePage} target="_blank" rel="noreferrer" className="hover:underline">
            Photo: Wikipedia
          </a>
        </figcaption>
      )}
    </figure>
  );
}
