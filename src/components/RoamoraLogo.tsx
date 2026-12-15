interface RoamoraLogoProps {
  variant?: 'auto' | 'dark' | 'light';
  className?: string;
  size?: 'sm' | 'md';
}

const LIGHT_BG_LOGO = '/assets/aistudio/roamora-logo-for-light-background_644e9bbc.png';
const DARK_BG_LOGO = '/assets/aistudio/image_6d8698c7.png';

export function RoamoraLogo({
  variant = 'auto',
  className = '',
  size = 'md',
}: RoamoraLogoProps) {
  const heightClass = size === 'sm' ? 'h-8 sm:h-9' : 'h-10 sm:h-11';

  if (variant === 'light') {
    return (
      <span className={`inline-flex items-center whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={DARK_BG_LOGO}
          alt="ROAMORA — Travel Where The Map Goes Quiet"
          className={`${heightClass} w-auto object-contain block`}
        />
      </span>
    );
  }

  if (variant === 'dark') {
    return (
      <span className={`inline-flex items-center whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={LIGHT_BG_LOGO}
          alt="ROAMORA — Travel Where The Map Goes Quiet"
          className={`${heightClass} w-auto object-contain block`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={LIGHT_BG_LOGO}
        alt="ROAMORA — Travel Where The Map Goes Quiet"
        className={`${heightClass} w-auto object-contain block dark:hidden`}
      />
      <img
        src={DARK_BG_LOGO}
        alt="ROAMORA — Travel Where The Map Goes Quiet"
        className={`${heightClass} w-auto object-contain hidden dark:block`}
      />
    </span>
  );
}
