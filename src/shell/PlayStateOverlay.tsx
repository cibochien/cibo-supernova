export interface PlayOverlayBadge {
  readonly kind: 'play' | 'pause';
  readonly seq: number;
}

interface PlayStateOverlayProps {
  readonly overlay: PlayOverlayBadge | null;
}

/**
 * 跨工具共用播放／暫停中央動態淡出徽章。
 */
export function PlayStateOverlay({ overlay }: PlayStateOverlayProps) {
  if (!overlay) {
    return null;
  }

  return (
    <div
      key={overlay.seq}
      className="animate-yt-badge pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
    >
      <div
        className={`flex h-20 w-20 items-center justify-center rounded-full shadow-lg ${
          overlay.kind === 'pause'
            ? 'bg-rose-600/85 text-white'
            : 'bg-slate-900/75 text-white'
        }`}
      >
        {overlay.kind === 'play' ? (
          <svg viewBox="0 0 24 24" className="ml-1 h-9 w-9 fill-current" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-9 w-9 fill-current" aria-hidden="true">
            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
          </svg>
        )}
      </div>
    </div>
  );
}
