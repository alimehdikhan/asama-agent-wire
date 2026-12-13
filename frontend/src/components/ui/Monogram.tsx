import clsx from 'clsx'
import { companyColor } from '@/lib/companyColor'
import { initials } from '@/lib/format'
import { useSharpLogo } from '@/lib/useSharpLogo'

const sizes = {
  xs: 'size-5 text-[8.5px]',
  md: 'size-8 text-[11px]',
  lg: 'size-14 text-ui',
}

/** Company mark: the real logo on a white tile when a sharp one exists, otherwise initials
 *  on the company's own colour. Rounded like an app icon. */
export function Monogram({
  name,
  logo,
  size = 'md',
  className,
}: {
  name: string
  logo?: string | null
  size?: keyof typeof sizes
  className?: string
}) {
  const sharp = useSharpLogo(logo)
  const shape = 'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[24%]'

  if (sharp && logo) {
    return (
      <span aria-hidden className={clsx(shape, 'bg-white ring-1 ring-black/8', sizes[size], className)}>
        <img src={logo} alt="" className="size-full object-contain p-[9%]" loading="lazy" decoding="async" />
      </span>
    )
  }
  return (
    <span
      aria-hidden
      style={{ backgroundColor: companyColor(name) }}
      className={clsx(shape, 'font-sans font-semibold tracking-tight text-white', sizes[size], className)}
    >
      {initials(name)}
    </span>
  )
}
