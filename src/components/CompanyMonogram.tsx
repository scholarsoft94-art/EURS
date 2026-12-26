import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface MonogramProps {
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyMonogram({ initials, color, size = 'md' }: MonogramProps) {
  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-xs rounded-md'
      : size === 'lg'
        ? 'w-14 h-14 text-base rounded-lg'
        : 'w-11 h-11 text-sm rounded-lg';

  return (
    <div
      className={`${sizeClass} shrink-0 flex items-center justify-center font-display font-semibold tracking-tight text-white select-none`}
      style={{ backgroundColor: color || '#1E3A5F' }}
      aria-hidden="true"
    >
      {initials.slice(0, 3).toUpperCase()}
    </div>
  );
}

interface WorkspaceImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export function ResilientImage({ src, alt, fallbackTitle, className = '' }: WorkspaceImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF1F5] text-[#4B5563] p-6 text-center ${className}`}
      >
        <Building2 className="w-7 h-7 text-[#6B7280] mb-2" strokeWidth={1.5} />
        <span className="font-display text-sm font-semibold text-[#111827]">{fallbackTitle}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
