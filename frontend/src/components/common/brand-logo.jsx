import unismartLogo from '../../assets/files/unismart-ai-logo.svg';
import unismartLogoWhite from '../../assets/files/unismart-ai-logo-white.svg';
import unismartIcon from '../../assets/files/unismart-ai-icon.svg';
import unismartIconWhite from '../../assets/files/unismart-ai-icon-white.svg';

/**
 * UniSmart AI Official Brand Logo Component
 * @param {'full' | 'icon'} variant - 'full' (horizontal with wordmark) or 'icon' (square book/AI glyph)
 * @param {'dark' | 'light'} theme - 'dark' (white text/pages for dark backgrounds) or 'light' (navy text/pages for light backgrounds)
 * @param {string} className - Tailwind CSS classes for sizing and spacing
 * @param {string} alt - Accessibility alt text
 */
export function BrandLogo({
  variant = 'full',
  theme = 'dark',
  className = '',
  alt = 'UniSmart AI',
  ...props
}) {
  if (variant === 'icon') {
    const iconSrc = theme === 'light' ? unismartIcon : unismartIconWhite;
    return (
      <img
        src={iconSrc}
        alt={alt}
        className={`object-contain shrink-0 ${className || 'w-8 h-8'}`}
        {...props}
      />
    );
  }

  const src = theme === 'light' ? unismartLogo : unismartLogoWhite;

  return (
    <img
      src={src}
      alt={alt}
      className={`object-contain shrink-0 ${className || 'h-8 w-auto'}`}
      {...props}
    />
  );
}

/**
 * UniSmart AI Official Symbol Icon Component (Square open book + AI network)
 * @param {'dark' | 'light'} theme - 'dark' for dark backgrounds, 'light' for light backgrounds
 */
export function BrandIcon({ theme = 'dark', className = '', alt = 'UniSmart AI Icon', ...props }) {
  const iconSrc = theme === 'light' ? unismartIcon : unismartIconWhite;
  return (
    <img
      src={iconSrc}
      alt={alt}
      className={`object-contain shrink-0 ${className || 'w-8 h-8'}`}
      {...props}
    />
  );
}

export default BrandLogo;
