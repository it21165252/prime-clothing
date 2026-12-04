import type { InputHTMLAttributes } from 'react';
import { SearchIcon } from '../Icons';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'className' | 'type'> & {
  className?: string;
};

export function AdminSearchInput({ className = '', ...props }: Props) {
  return (
    <div className={`relative ${className}`.trim()}>
      <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
      <input
        {...props}
        type="search"
        className="h-11 w-full rounded-lg border border-white/10 bg-white/5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-red-500"
      />
    </div>
  );
}
