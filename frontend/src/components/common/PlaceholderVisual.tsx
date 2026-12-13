import * as React from 'react'

export interface PlaceholderVisualProps {
  className?: string
  src?: string
  fallbackSrc?: string
  alt?: string
  fit?: 'cover' | 'contain'
  imageClassName?: string
}

export const PlaceholderVisual: React.FC<PlaceholderVisualProps> = ({
  className,
  src,
  fallbackSrc,
  alt = '',
  fit = 'contain',
  imageClassName,
}) => {
  if (src) {
    return (
      <div className={'relative h-full w-full overflow-hidden bg-light-surface-container-lowest ' + (className ?? '')}>
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={(event) => {
            // Fall back to the related product image once, then keep the card
            // clean if both paths are unreachable.
            const image = event.currentTarget
            if (fallbackSrc && image.src !== fallbackSrc) {
              image.src = fallbackSrc
              return
            }
            image.style.visibility = 'hidden'
          }}
          className={[
            'absolute inset-0 h-full w-full',
            fit === 'contain' ? 'object-contain' : 'object-cover',
            imageClassName ?? '',
          ].join(' ')}
        />
      </div>
    )
  }

  return (
    <div
      className={
        'relative h-full w-full overflow-hidden bg-gradient-to-br from-light-surface-container-low via-light-surface-container to-light-surface-container-high ' +
        (className ?? '')
      }
      aria-hidden="true"
    >
      <div className="absolute inset-0 opacity-70 [background:radial-gradient(circle_at_28%_18%,rgba(18,105,55,0.12),transparent_55%),radial-gradient(circle_at_78%_82%,rgba(0,79,38,0.10),transparent_55%)]" />
      <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-light-outline-variant/50" />
      <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-light-outline-variant/35" />
    </div>
  )
}
