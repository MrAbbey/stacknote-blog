'use client';

import { useState } from 'react';
import { cn } from '@/components/ui';
import type { CoverVariant } from '@/types';

/** 无 coverImageUrl 时按 coverVariant 渲染抽象几何占位封面（ORANGE / CYAN / DUSK / NONE） */
function GeometryCover({ variant }: { variant: CoverVariant }) {
  if (variant === 'NONE') {
    return <div className="h-full w-full bg-[#12161C]" />;
  }
  const themes: Record<Exclude<CoverVariant, 'NONE'>, { bg: string; main: string; second: string; third: string }> = {
    ORANGE: { bg: '#16202B', main: '#FF5A36', second: '#2C7C96', third: '#1E3A4C' },
    CYAN: { bg: '#131C24', main: '#4CC9F0', second: '#8A3B2E', third: '#1B2E3A' },
    DUSK: { bg: '#17171F', main: '#8A3B2E', second: '#4CC9F0', third: '#241E2E' },
  };
  const t = themes[variant];
  return (
    <div className="relative h-full w-full overflow-hidden" style={{ backgroundColor: t.bg }}>
      <div
        className="absolute rounded-full"
        style={{ width: '78%', aspectRatio: '1', right: '-18%', top: '-34%', backgroundColor: t.main }}
      />
      <div
        className="absolute rounded-full"
        style={{ width: '62%', aspectRatio: '1', left: '-12%', bottom: '-42%', backgroundColor: t.second }}
      />
      <div
        className="absolute rounded-full opacity-80"
        style={{ width: '44%', aspectRatio: '1', left: '18%', top: '28%', backgroundColor: t.third }}
      />
    </div>
  );
}

export function CoverImage({
  src,
  variant = 'ORANGE',
  alt = '',
  className,
  imgClassName,
}: {
  src?: string | null;
  variant?: CoverVariant;
  alt?: string;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImg = !!src && !failed;
  return (
    <div className={cn('relative overflow-hidden bg-surface-panel', className)}>
      {showImg ? (
        <img
          src={src as string}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          className={cn('h-full w-full object-cover', imgClassName)}
        />
      ) : (
        <GeometryCover variant={variant} />
      )}
    </div>
  );
}
