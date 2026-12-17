import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '../lib/cn.ts'

export type PillVariant = 'dark' | 'light' | 'lichen' | 'outline'
export type PillSize = 'sm' | 'md' | 'lg'

interface PillBaseProps {
  /**
   * dark — charcoal pill (light grounds) · light — mist pill (dark grounds and photography)
   * lichen — the one CTA per screen, DARK GROUNDS ONLY · outline — hairline pill, adapts to the text colour
   */
  variant?: PillVariant
  size?: PillSize
  /** Trailing arrow, set apart from the label; nudges right on hover. */
  arrow?: boolean
  className?: string
  children: ReactNode
}

type PillAsButton = PillBaseProps & { to?: never; href?: never } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>
type PillAsRouterLink = PillBaseProps & { to: LinkProps['to']; href?: never } & Omit<LinkProps, 'to' | 'className' | 'children'>
type PillAsAnchor = PillBaseProps & { href: string; to?: never } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'>

export type PillButtonProps = PillAsButton | PillAsRouterLink | PillAsAnchor

const base =
  'group/pill inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border font-sans font-medium ' +
  'select-none cursor-pointer transition-[background-color,color,border-color] duration-200 ease-out ' +
  'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 ' +
  'active:translate-y-px motion-reduce:active:translate-y-0'

const variants: Record<PillVariant, string> = {
  dark: 'border-charcoal bg-charcoal text-mist hover:border-soot hover:bg-soot',
  light: 'border-mist bg-mist text-charcoal hover:border-ash-light hover:bg-ash-light',
  lichen: 'border-lichen bg-lichen text-fern hover:border-ash-light hover:bg-ash-light',
  outline:
    'border-[color-mix(in_srgb,currentColor_32%,transparent)] bg-transparent text-current hover:border-current',
}

const sizes: Record<PillSize, string> = {
  sm: 'h-8 px-4 text-[0.8125rem] pointer-coarse:h-11',
  md: 'h-10 px-5 type-small pointer-coarse:h-11',
  lg: 'h-13 px-6 type-body',
}

function Arrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5 transition-transform duration-200 ease-out group-hover/pill:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover/pill:translate-x-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  )
}

/** Pill button. Renders a router <Link> with `to`, an <a> with `href`, otherwise a <button>. */
export default function PillButton(props: PillButtonProps) {
  const { variant = 'dark', size = 'md', arrow = false, className, children, ...rest } = props
  const classes = cn(base, variants[variant], sizes[size], className)
  const content = (
    <>
      <span>{children}</span>
      {arrow && <Arrow />}
    </>
  )

  if ('to' in rest && rest.to !== undefined) {
    return (
      <Link className={classes} {...(rest as Omit<PillAsRouterLink, keyof PillBaseProps>)}>
        {content}
      </Link>
    )
  }
  if ('href' in rest && rest.href !== undefined) {
    return (
      <a className={classes} {...(rest as Omit<PillAsAnchor, keyof PillBaseProps>)}>
        {content}
      </a>
    )
  }
  const { type = 'button', ...buttonRest } = rest as Omit<PillAsButton, keyof PillBaseProps>
  return (
    <button type={type} className={classes} {...buttonRest}>
      {content}
    </button>
  )
}
