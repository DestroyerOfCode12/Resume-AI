import React, { useEffect, useState } from 'react';

interface ScoreGaugeProps {
  value: number;
  label: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ value, label }) => {
  const [animatedValue, setAnimatedValue] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedValue(value);
    }, 100);
    return () => clearTimeout(timer);
  }, [value]);

  const radius = 60;
  const strokeWidth = 10;
  const pathLength = Math.PI * radius; // 188.495
  const strokeDashoffset = pathLength - (animatedValue / 100) * pathLength;

  let color = '#EF4444'; // Red < 50
  if (value >= 75) {
    color = '#10B981'; // Green >= 75
  } else if (value >= 50) {
    color = '#F59E0B'; // Amber 50-74
  }

  return (
    <div className="flex flex-col items-center justify-center bg-[#141720] border border-[#252A3D] p-5 rounded-2xl w-full max-w-[200px] text-center">
      <div className="relative w-40 h-24">
        <svg className="w-full h-full" viewBox="0 0 160 100">
          {/* Background Arc */}
          <path
            d="M 20,90 A 60,60 0 0,1 140,90"
            fill="none"
            stroke="#252A3D"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          {/* Highlight Indicator Arc */}
          <path
            d="M 20,90 A 60,60 0 0,1 140,90"
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={pathLength}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center justify-end h-16">
          <span className="text-3xl font-bold text-[#F1F5F9] leading-none">
            {Math.round(animatedValue)}%
          </span>
        </div>
      </div>
      <span className="text-xs font-semibold text-[#94A3B8] uppercase tracking-wider mt-2">
        {label}
      </span>
    </div>
  );
};
