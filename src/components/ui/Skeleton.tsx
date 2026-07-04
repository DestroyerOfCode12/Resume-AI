import React from 'react';

interface SkeletonProps {
  width?: string;
  height?: string;
  rounded?: string;
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = 'w-full',
  height = 'h-4',
  rounded = 'rounded-md',
  className = '',
}) => {
  return (
    <div
      className={`animate-pulse bg-[#1C2030]/60 ${width} ${height} ${rounded} ${className}`}
      style={{
        backgroundImage: 'linear-gradient(90deg, rgba(28,32,48,0.6) 25%, rgba(40,46,68,0.7) 50%, rgba(28,32,48,0.6) 75%)',
        backgroundSize: '200% 100%',
      }}
    />
  );
};
