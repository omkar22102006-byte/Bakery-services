import { useState } from 'react';
import { CategoryMeta } from '../data/categories';

function CategoryFallbackSVG({ kind }: { kind: CategoryMeta['fallbackKind'] }) {
  switch (kind) {
    case 'catering':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#EDF7F2" />
          <circle cx="40" cy="40" r="24" fill="#D8EFE4" />
          <path d="M22 48h36M26 48c0-9 6-14 14-14s14 5 14 14" stroke="#1B6B4C" strokeWidth="2.5" fill="#FFFFFF" strokeLinecap="round" />
          <circle cx="40" cy="30" r="3" fill="#E999AD" />
          <path d="M18 52h44" stroke="#1B6B4C" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'utilities':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#EEF5FC" />
          <circle cx="40" cy="40" r="24" fill="#DCEBFA" />
          <rect x="24" y="26" width="32" height="30" rx="5" fill="#FFFFFF" stroke="#2C5985" strokeWidth="2.4" />
          <rect x="29" y="37" width="22" height="14" rx="2.5" fill="#CBE0F4" stroke="#2C5985" strokeWidth="1.8" />
          <circle cx="32" cy="31.5" r="1.8" fill="#2C5985" />
          <circle cx="40" cy="31.5" r="1.8" fill="#2C5985" />
          <circle cx="48" cy="31.5" r="1.8" fill="#E999AD" />
        </svg>
      );
    case 'staff':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#FEF8EB" />
          <circle cx="40" cy="40" r="24" fill="#F9ECCE" />
          <path d="M30 29c-4 0-7 3-7 7 0 3 2 5 4 6v7h26v-7c2-1 4-3 4-6 0-4-3-7-7-7-2-4-6-6-10-6s-8 2-10 6z" fill="#FFFFFF" stroke="#875813" strokeWidth="2.3" strokeLinejoin="round" />
          <path d="M27 49h26v5H27z" fill="#E8C675" stroke="#875813" strokeWidth="2" />
        </svg>
      );
    case 'cake':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#FDF0F3" />
          <rect x="24" y="36" width="32" height="20" rx="4" fill="#FFFFFF" stroke="#9B3150" strokeWidth="2.2" />
          <path d="M24 44c4 3 8-3 16 0s12-3 16 0" stroke="#E999AD" strokeWidth="2.5" fill="none" />
          <circle cx="40" cy="29" r="5" fill="#E999AD" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#FEF8EB" />
          <ellipse cx="40" cy="44" rx="20" ry="14" fill="#FFFFFF" stroke="#875813" strokeWidth="2.2" />
          <path d="M32 37l4 8M40 35l4 10M48 37l4 8" stroke="#E8C675" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'cookie':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#F3EFFA" />
          <circle cx="40" cy="40" r="18" fill="#FFFFFF" stroke="#524380" strokeWidth="2.2" />
          <circle cx="34" cy="35" r="2.2" fill="#B4A3DC" />
          <circle cx="46" cy="37" r="2" fill="#B4A3DC" />
          <circle cx="41" cy="47" r="2.3" fill="#B4A3DC" />
        </svg>
      );
    case 'ingredients':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#EDF7F2" />
          <path d="M25 36h30l-4 20H29l-4-20z" fill="#FFFFFF" stroke="#1B6B4C" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M30 36c0-6 20-6 20 0" fill="#D8EFE4" stroke="#1B6B4C" strokeWidth="2" />
        </svg>
      );
    case 'packaging':
      return (
        <svg viewBox="0 0 80 80" className="w-full h-full" aria-hidden="true">
          <rect width="80" height="80" fill="#FDF0F3" />
          <rect x="24" y="30" width="32" height="26" rx="3" fill="#FFFFFF" stroke="#9B3150" strokeWidth="2.2" />
          <path d="M40 30v26M24 43h32" stroke="#E999AD" strokeWidth="2.2" />
        </svg>
      );
  }
}

export function CategoryArt({
  category,
  className = 'w-12 h-12 rounded-xl',
}: {
  category: CategoryMeta;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden shrink-0 ${category.bgClass} ${className}`}>
      {category.image && !failed ? (
        <img
          src={category.image}
          alt={category.label}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <CategoryFallbackSVG kind={category.fallbackKind} />
      )}
    </div>
  );
}
