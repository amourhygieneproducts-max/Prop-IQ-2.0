
import { cn } from '@/lib/utils';
import Image from 'next/image';

export const Logo = ({ className, width, height }: { className?: string, width?: number, height?: number }) => {
  return (
    <Image
      src="/logo.png"
      alt="PropIQ Logo"
      width={width ?? 40}
      height={height ?? 40}
      className={cn(className)}
    />
  );
};
