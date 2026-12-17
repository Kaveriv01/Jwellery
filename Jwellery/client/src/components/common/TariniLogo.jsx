/**
 * Brand logo featuring the four-pointed star motif above the TARINI wordmark.
 * @param {object} props
 * @param {'light'|'dark'} [props.variant='light'] - 'light' for light surfaces, 'dark' for dark surfaces
 * @param {boolean} [props.iconOnly=false] - Render only the star emblem (e.g., collapsed sidebar)
 * @param {'sm'|'md'|'lg'} [props.size='md'] - Wordmark scale preset
 * @param {'center'|'left'} [props.align='center'] - Horizontal alignment
 * @param {string} [props.className=''] - Optional wrapper classes
 */
export default function TariniLogo({
  variant = 'light',
  iconOnly = false,
  size = 'md',
  align = 'center',
  className = '',
}) {
  const isDarkSurface = variant === 'dark';

  const sizeMap = {
    sm: {
      star: 'w-3.5 h-3.5 mb-0.5',
      title: 'text-[18px] tracking-[0.2em]',
      sub: 'text-[6.5px] tracking-[0.26em] mt-0.5',
    },
    md: {
      star: 'w-4 h-4 lg:w-5 lg:h-5 mb-0.5',
      title: 'text-[20px] lg:text-[24px] tracking-[0.2em]',
      sub: 'text-[7.5px] tracking-[0.28em] mt-1',
    },
    lg: {
      star: 'w-5 h-5 mb-1',
      title: 'text-[24px] lg:text-[28px] tracking-[0.22em]',
      sub: 'text-[8px] tracking-[0.3em] mt-1',
    },
  };

  const preset = sizeMap[size] || sizeMap.md;

  return (
    <span
      className={`inline-flex flex-col ${
        align === 'left' ? 'items-start' : 'items-center'
      } justify-center select-none group ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`${
          iconOnly ? 'w-6 h-6' : preset.star
        } ${isDarkSurface ? 'text-[#C69B45]' : 'text-[#C5A059]'} group-hover:scale-110 transition-transform duration-300`}
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M12 0C12 5.5 16.5 10 22 10C16.5 10 12 14.5 12 24C12 14.5 7.5 10 2 10C7.5 10 12 5.5 12 0Z" />
      </svg>

      {!iconOnly && (
        <>
          <span
            className={`font-cinzel font-normal uppercase leading-none transition-colors ${preset.title} ${
              isDarkSurface
                ? 'text-white group-hover:text-[#C69B45]'
                : 'text-[#1F1517] group-hover:text-[#C5A059]'
            }`}
          >
            TARINI
          </span>
          <span
            className={`uppercase font-montserrat font-semibold ${preset.sub} ${
              isDarkSurface ? 'text-[#E8D7B5]/80' : 'text-[#756A63]'
            }`}
          >
            FINE JEWELLERY
          </span>
        </>
      )}
    </span>
  );
}
