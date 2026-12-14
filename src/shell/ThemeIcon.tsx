import { usePreferences, type UiSkin } from './preferences';

export type ThemeIconName =
  | 'package'
  | 'search'
  | 'tree'
  | 'leaf'
  | 'sparkles'
  | 'whale'
  | 'chart'
  | 'book'
  | 'bolt'
  | 'film'
  | 'compass'
  | 'library'
  | 'bulb'
  | 'folder'
  | 'link'
  | 'ruler'
  | 'sound'
  | 'speed'
  | 'trophy';

const CLASSIC_EMOJI: Record<ThemeIconName, string> = {
  package: '📦',
  search: '🔍',
  tree: '🌳',
  leaf: '🌿',
  sparkles: '✨',
  whale: '🐋',
  chart: '📊',
  book: '📖',
  bolt: '⚡',
  film: '🎬',
  compass: '🧭',
  library: '📚',
  bulb: '💡',
  folder: '📂',
  link: '🔗',
  ruler: '📐',
  sound: '🔊',
  speed: '⚡',
  trophy: '🏆',
};

function renderSvgPath(name: ThemeIconName) {
  switch (name) {
    case 'package':
      return (
        <>
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
        </>
      );
    case 'search':
      return (
        <>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </>
      );
    case 'tree':
      return (
        <>
          <circle cx="12" cy="5" r="2.5" />
          <circle cx="6" cy="16" r="2.5" />
          <circle cx="18" cy="16" r="2.5" />
          <path d="M10.5 7L7.5 13.8M13.5 7l3 6.8" />
        </>
      );
    case 'leaf':
      return (
        <>
          <path d="M19 5c-7 0-12 4-13 11 0 1.5 1.5 3 3 3 7 0 11-5 10-14z" />
          <path d="M6 19l6-6" />
        </>
      );
    case 'sparkles':
      return (
        <>
          <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
          <path d="M18.5 3.5v3M17 5h3" />
        </>
      );
    case 'whale':
      return (
        <>
          <path d="M3 13c0-4 3.5-7 8.5-7 3.8 0 6.5 2 7.5 4.5 1.2-.2 2.2-1 2.8-2-.2 2.5-1.2 4.5-3.2 5.5-.8 2.2-3.5 3.5-7.6 3.5-4.8 0-8-1.5-8-4.5z" />
          <circle cx="8" cy="12" r="0.8" fill="currentColor" />
        </>
      );
    case 'chart':
      return (
        <>
          <path d="M4 20h16" />
          <path d="M7 16v-5M12 16V7M17 16v-8" />
        </>
      );
    case 'book':
      return (
        <>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16H6.5A2.5 2.5 0 0 0 4 21V5.5z" />
          <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H12v16h5.5A2.5 2.5 0 0 1 20 21V5.5z" />
        </>
      );
    case 'bolt':
    case 'speed':
      return <path d="M13 2L4.5 13h6L9.5 22 19.5 11h-6L13 2z" />;
    case 'film':
      return (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M10 9.5l5 2.5-5 2.5v-5z" fill="currentColor" />
        </>
      );
    case 'compass':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M15.5 8.5l-2 5.5-5.5 2 2-5.5 5.5-2z" />
        </>
      );
    case 'library':
      return (
        <>
          <path d="M4 19h16" />
          <path d="M6 16V6M10 16V5M14 16V7M18 16l-1.5-9" />
        </>
      );
    case 'bulb':
      return (
        <>
          <path d="M9 18h6M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1 1.2 1 2.1h5c0-.9.3-1.6 1-2.1A6 6 0 0 0 12 3z" />
        </>
      );
    case 'folder':
      return <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />;
    case 'link':
      return (
        <>
          <path d="M10 14a4 4 0 0 1 0-5.6l2.4-2.4a4 4 0 0 1 5.6 5.6L16.5 13" />
          <path d="M14 10a4 4 0 0 1 0 5.6L11.6 18a4 4 0 0 1-5.6-5.6L7.5 11" />
        </>
      );
    case 'ruler':
      return (
        <>
          <path d="M4 20L20 4v16H4z" />
          <path d="M11 20v-2M15 20v-2" />
        </>
      );
    case 'sound':
      return (
        <>
          <path d="M11 5L6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
        </>
      );
    case 'trophy':
      return (
        <>
          <path d="M8 21h8M12 17v4" />
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
        </>
      );
  }
}

export function ThemeIcon({
  name,
  className = 'inline-block h-3.5 w-3.5 shrink-0 align-[-0.125em]',
  uiSkin: explicitSkin,
}: {
  readonly name: ThemeIconName;
  readonly className?: string;
  readonly uiSkin?: UiSkin;
}) {
  const { uiSkin: contextSkin } = usePreferences();
  const skin = explicitSkin ?? contextSkin;

  if (skin === 'default') {
    return <span aria-hidden="true">{CLASSIC_EMOJI[name]}</span>;
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {renderSvgPath(name)}
    </svg>
  );
}
