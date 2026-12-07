import type { SelectHTMLAttributes } from 'react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  className?: string;
};

/**
 * Native select for the dark admin. `color-scheme: dark` makes the browser draw the open
 * list dark, and the options get a solid dark background and white text so they never
 * inherit a tinted / translucent style from the closed control (e.g. order status colours).
 */
export function DarkSelect({ className = '', children, ...props }: Props) {
  return (
    <select
      {...props}
      className={`h-10 cursor-pointer rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none [color-scheme:dark] focus:border-red-500 [&_option]:bg-[#1b1b1b] [&_option]:text-white [&_option:checked]:bg-[#2a2a2a] ${className}`.trim()}
    >
      {children}
    </select>
  );
}
