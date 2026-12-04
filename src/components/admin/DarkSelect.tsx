import type { SelectHTMLAttributes } from 'react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  className?: string;
};

export function DarkSelect({ className = '', children, ...props }: Props) {
  return (
    <select
      {...props}
      className={`h-10 rounded-lg border border-white/20 bg-[#141414] px-3 text-sm text-white outline-none focus:border-red-500 ${className}`.trim()}
    >
      {children}
    </select>
  );
}
