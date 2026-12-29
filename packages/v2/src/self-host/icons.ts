import { block, ref, SELF_HOST_IDS as ids, type SeedModule } from './model.ts';

export const iconsModule: SeedModule = {
  id: ids.iconsModule,
  realizes: ids.outlinerFeature,
  payload: {
    filePath: 'src/components/Icons.tsx',
    language: 'tsx',
    header: "import type { CSSProperties } from 'react';",
  },
  blocks: [
    block(
      ids.iconNameType,
      'IconName',
      'type',
      `export type IconName =
  | 'search'
  | 'chevronRight'
  | 'chevronDown'
  | 'chevronLeft'
  | 'arrowRight'
  | 'arrowLeft'
  | 'plus'
  | 'x'
  | 'crosshair'
  | 'arrowUpRight'
  | 'filter'
  | 'play'
  | 'check'
  | 'alert'
  | 'history'
  | 'sun'
  | 'moon'
  | 'trash'
  | 'code'
  | 'layers'
  | 'refresh'
  | 'eye'
  | 'gitBranch'
  | 'sparkles'
  | 'fileText'
  | 'database'
  | 'link'
  | 'checkCircle'
  | 'xCircle'
  | 'clock';`,
    ),
    block(
      ids.iconComponentBlock,
      'Icon',
      'component',
      `export function Icon({
  name,
  size = 16,
  strokeWidth = 1.75,
  className,
  style,
}: {
  name: ${ref(ids.iconNameType)};
  size?: number;
  strokeWidth?: number;
  className?: string;
  style?: CSSProperties;
}) {
  let glyph = null;
  switch (name) {
    case 'search':
      glyph = (
        <>
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </>
      );
      break;
    case 'chevronRight':
      glyph = <path d="m9 18 6-6-6-6" />;
      break;
    case 'chevronDown':
      glyph = <path d="m6 9 6 6 6-6" />;
      break;
    case 'chevronLeft':
      glyph = <path d="m15 18-6-6 6-6" />;
      break;
    case 'arrowRight':
      glyph = (
        <>
          <path d="M5 12h14" />
          <path d="m12 5 7 7-7 7" />
        </>
      );
      break;
    case 'arrowLeft':
      glyph = (
        <>
          <path d="m12 19-7-7 7-7" />
          <path d="M19 12H5" />
        </>
      );
      break;
    case 'plus':
      glyph = (
        <>
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </>
      );
      break;
    case 'x':
      glyph = (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      );
      break;
    case 'crosshair':
      glyph = (
        <>
          <circle cx="12" cy="12" r="9" />
          <line x1="22" y1="12" x2="18" y2="12" />
          <line x1="6" y1="12" x2="2" y2="12" />
          <line x1="12" y1="6" x2="12" y2="2" />
          <line x1="12" y1="22" x2="12" y2="18" />
        </>
      );
      break;
    case 'arrowUpRight':
      glyph = (
        <>
          <path d="M7 7h10v10" />
          <path d="M7 17 17 7" />
        </>
      );
      break;
    case 'filter':
      glyph = <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />;
      break;
    case 'play':
      glyph = <polygon points="6 3 20 12 6 21 6 3" />;
      break;
    case 'check':
      glyph = <path d="M20 6 9 17l-5-5" />;
      break;
    case 'alert':
      glyph = (
        <>
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
        </>
      );
      break;
    case 'history':
      glyph = (
        <>
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
          <path d="M12 7v5l4 2" />
        </>
      );
      break;
    case 'sun':
      glyph = (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </>
      );
      break;
    case 'moon':
      glyph = <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />;
      break;
    case 'trash':
      glyph = (
        <>
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        </>
      );
      break;
    case 'code':
      glyph = (
        <>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </>
      );
      break;
    case 'layers':
      glyph = (
        <>
          <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
          <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
          <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
        </>
      );
      break;
    case 'refresh':
      glyph = (
        <>
          <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
          <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
          <path d="M8 16H3v5" />
        </>
      );
      break;
    case 'eye':
      glyph = (
        <>
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      );
      break;
    case 'gitBranch':
      glyph = (
        <>
          <line x1="6" y1="3" x2="6" y2="15" />
          <circle cx="18" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <path d="M18 9a9 9 0 0 1-9 9" />
        </>
      );
      break;
    case 'sparkles':
      glyph = (
        <>
          <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
          <path d="M20 3v4" />
          <path d="M22 5h-4" />
        </>
      );
      break;
    case 'fileText':
      glyph = (
        <>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4" />
          <path d="M10 9H8" />
          <path d="M16 13H8" />
          <path d="M16 17H8" />
        </>
      );
      break;
    case 'database':
      glyph = (
        <>
          <ellipse cx="12" cy="5" rx="9" ry="3" />
          <path d="M3 5v14a9 3 0 0 0 18 0V5" />
          <path d="M3 12a9 3 0 0 0 18 0" />
        </>
      );
      break;
    case 'link':
      glyph = (
        <>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </>
      );
      break;
    case 'checkCircle':
      glyph = (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m9 12 2 2 4-4" />
        </>
      );
      break;
    case 'xCircle':
      glyph = (
        <>
          <circle cx="12" cy="12" r="10" />
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </>
      );
      break;
    case 'clock':
      glyph = (
        <>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </>
      );
      break;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      {glyph}
    </svg>
  );
}`,
    ),
  ],
};
