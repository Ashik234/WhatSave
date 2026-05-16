import React from 'react';

const Logo = ({ size = 48, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer circle - WhatsApp green theme */}
      <circle cx="50" cy="50" r="45" fill="#25D366" />
      
      {/* Chat bubble shape */}
      <path
        d="M50 20C33.43 20 20 32.43 20 48c0 5.52 1.64 10.66 4.45 15L20 75l12.5-4.2c4.1 2.4 8.9 3.7 14 3.7 16.57 0 30-13.43 30-30S66.57 20 50 20z"
        fill="white"
      />
      
      {/* Download/Save arrow */}
      <g transform="translate(50, 45)">
        {/* Arrow shaft */}
        <rect x="-3" y="-15" width="6" height="20" fill="#25D366" rx="2" />
        
        {/* Arrow head */}
        <path
          d="M-10 5 L0 15 L10 5 L7 2 L0 9 L-7 2 Z"
          fill="#25D366"
        />
        
        {/* Base line (save indicator) */}
        <rect x="-12" y="16" width="24" height="3" fill="#25D366" rx="1.5" />
      </g>
    </svg>
  );
};

export default Logo;
