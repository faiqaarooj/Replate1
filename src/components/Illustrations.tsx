import React from 'react';
import { CurrencyCode } from '../data/surplusMeals';

export const BoyWithSpoonSvg: React.FC<{ className?: string }> = ({ className = 'w-28 h-36' }) => (
  <svg viewBox="0 0 120 165" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Legs */}
    <path d="M51 106 L48 144" stroke="#101420" strokeWidth="3.2" strokeLinecap="round" />
    <path d="M70 106 L74 144" stroke="#101420" strokeWidth="3.2" strokeLinecap="round" />
    <rect x="44" y="96" width="32" height="44" rx="8" fill="#2454EE" stroke="#101420" strokeWidth="3" />
    <line x1="60" y1="112" x2="60" y2="140" stroke="#101420" strokeWidth="3" />
    {/* Shoes */}
    <path d="M40 143 C40 139 52 139 54 145 L54 149 L38 149 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="2.8" strokeLinejoin="round" />
    <path d="M67 143 C67 139 79 139 82 145 L82 149 L65 149 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="2.8" strokeLinejoin="round" />
    {/* Torso (Lime shirt) */}
    <path d="M40 60 C40 53 47 50 60 50 C73 50 80 53 80 60 L82 100 L38 100 Z" fill="#D9FF54" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    {/* Left Arm + Spoon */}
    <path d="M41 64 C28 70 22 83 25 94" stroke="#101420" strokeWidth="3" strokeLinecap="round" />
    <path d="M42 63 L31 89 L38 92 L46 72" fill="#D9FF54" stroke="#101420" strokeWidth="2.8" strokeLinejoin="round" />
    <circle cx="27" cy="94" r="5" fill="#C9926E" stroke="#101420" strokeWidth="2.5" />
    {/* Spoon */}
    <line x1="25" y1="93" x2="18" y2="112" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="17" cy="115" rx="4.5" ry="6" fill="#CBD5E1" stroke="#101420" strokeWidth="2.2" />
    {/* Right Arm */}
    <path d="M78 63 L86 88 L79 91 L74 73" fill="#D9FF54" stroke="#101420" strokeWidth="2.8" strokeLinejoin="round" />
    <circle cx="83" cy="92" r="5" fill="#C9926E" stroke="#101420" strokeWidth="2.5" />
    {/* Neck & Head */}
    <rect x="54" y="42" width="12" height="10" rx="3" fill="#C9926E" stroke="#101420" strokeWidth="2.6" />
    <circle cx="60" cy="30" r="16" fill="#C9926E" stroke="#101420" strokeWidth="3" />
    {/* Curly Hair */}
    <path
      d="M44 26 C41 16 49 9 57 11 C61 6 70 8 73 14 C79 16 79 24 75 28 C72 22 65 20 57 21 C51 21 47 24 44 26 Z"
      fill="#101420"
    />
    {/* Eyes & Smile */}
    <circle cx="55" cy="29" r="1.8" fill="#101420" />
    <circle cx="66" cy="29" r="1.8" fill="#101420" />
    <path d="M56 35 Q61 39 65 35" stroke="#101420" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const BoyEatingSvg: React.FC<{ className?: string }> = ({ className = 'w-32 h-44' }) => (
  <svg viewBox="0 0 140 190" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Pants */}
    <path d="M52 115 L88 115 L92 170 L74 170 L70 135 L66 170 L48 170 Z" fill="#2454EE" stroke="#101420" strokeWidth="3.2" strokeLinejoin="round" />
    {/* Shoes */}
    <path d="M44 170 C44 165 61 165 64 172 L64 177 L42 177 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    <path d="M76 170 C76 165 94 165 97 172 L97 177 L74 177 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    {/* Lime Shirt */}
    <path d="M47 64 C47 56 56 53 70 53 C84 53 93 56 93 64 L94 116 L46 116 Z" fill="#D9FF54" stroke="#101420" strokeWidth="3.2" strokeLinejoin="round" />
    {/* Right Arm raised with spoon */}
    <path d="M50 67 L34 55 L42 46 L56 59" fill="#D9FF54" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="38" cy="49" r="5.5" fill="#C9926E" stroke="#101420" strokeWidth="2.6" />
    <line x1="38" y1="49" x2="54" y2="41" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="56" cy="40" rx="5" ry="3.2" fill="#CBD5E1" stroke="#101420" strokeWidth="2.2" />
    {/* Left Arm */}
    <path d="M90 67 L102 95 L93 99 L84 78" fill="#D9FF54" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="98" cy="100" r="5.5" fill="#C9926E" stroke="#101420" strokeWidth="2.6" />
    {/* Head */}
    <rect x="64" y="43" width="12" height="12" rx="3" fill="#C9926E" stroke="#101420" strokeWidth="2.8" />
    <circle cx="70" cy="30" r="18" fill="#C9926E" stroke="#101420" strokeWidth="3.2" />
    {/* Curly Hair */}
    <path
      d="M52 26 C49 14 58 6 68 8 C74 3 84 6 86 14 C91 17 90 26 85 30 C82 22 73 20 65 21 C59 22 55 24 52 26 Z"
      fill="#101420"
    />
    {/* Open Mouth & Eyes */}
    <circle cx="64" cy="28" r="2" fill="#101420" />
    <circle cx="76" cy="28" r="2" fill="#101420" />
    <ellipse cx="67" cy="38" rx="4.5" ry="3.5" fill="#101420" />
  </svg>
);

export const RupeeNoteSvg: React.FC<{ className?: string; currency?: CurrencyCode }> = ({
  className = 'w-44 h-28',
  currency = 'PKR',
}) => (
  <svg viewBox="0 0 210 120" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g transform="rotate(6 105 60)">
      <rect x="14" y="18" width="182" height="84" rx="10" fill="#D9FF54" stroke="#101420" strokeWidth="3.5" />
      <rect x="24" y="27" width="162" height="66" rx="5" fill="#C6F432" stroke="#101420" strokeWidth="2" strokeDasharray="4 3" />
      <circle cx="105" cy="60" r="24" fill="#D9FF54" stroke="#101420" strokeWidth="2.5" />
      <text
        x="105"
        y={currency === 'PKR' ? '67' : '69'}
        textAnchor="middle"
        fill="#101420"
        fontSize={currency === 'PKR' ? '22' : '28'}
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {currency === 'PKR' ? 'Rs' : '$'}
      </text>
      <circle cx="40" cy="40" r="4" fill="#101420" />
      <circle cx="170" cy="80" r="4" fill="#101420" />
    </g>
  </svg>
);

export const WalkingBoySvg: React.FC<{ className?: string }> = ({ className = 'w-32 h-44' }) => (
  <svg viewBox="0 0 140 190" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Legs walking */}
    <path d="M62 115 L44 166 L58 170 L72 125 L88 168 L102 162 L82 115 Z" fill="#2454EE" stroke="#101420" strokeWidth="3.2" strokeLinejoin="round" />
    {/* Sneakers */}
    <path d="M35 166 C34 160 51 162 56 168 L54 174 L32 172 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="2.8" strokeLinejoin="round" />
    <path d="M88 167 C90 161 107 162 111 168 L108 174 L86 172 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="2.8" strokeLinejoin="round" />
    {/* Back Arm */}
    <path d="M52 67 L32 95 L40 100 L56 76" fill="#D9FF54" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="34" cy="99" r="5" fill="#C9926E" stroke="#101420" strokeWidth="2.5" />
    {/* Lime Shirt */}
    <path d="M49 62 C50 54 58 51 71 51 C84 51 92 55 92 63 L90 116 L49 116 Z" fill="#D9FF54" stroke="#101420" strokeWidth="3.2" strokeLinejoin="round" />
    {/* Front Arm swinging */}
    <path d="M88 64 L110 88 L103 95 L84 74" fill="#D9FF54" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    <circle cx="109" cy="93" r="5.5" fill="#C9926E" stroke="#101420" strokeWidth="2.5" />
    {/* Head */}
    <rect x="65" y="41" width="12" height="12" rx="3" fill="#C9926E" stroke="#101420" strokeWidth="2.8" />
    <circle cx="71" cy="29" r="18" fill="#C9926E" stroke="#101420" strokeWidth="3.2" />
    {/* Curly Hair */}
    <path
      d="M52 25 C49 14 57 5 67 8 C73 2 84 5 87 13 C93 16 91 25 86 29 C82 21 74 19 66 20 C60 21 56 23 52 25 Z"
      fill="#101420"
    />
    <circle cx="66" cy="28" r="2" fill="#101420" />
    <circle cx="78" cy="28" r="2" fill="#101420" />
    <path d="M67 35 Q73 40 78 35" stroke="#101420" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

export const DiscoverIllustrationSvg: React.FC<{ className?: string }> = ({ className = 'w-32 h-24' }) => (
  <svg viewBox="0 0 150 110" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Plate */}
    <ellipse cx="64" cy="60" rx="40" ry="30" fill="#FFFFFF" stroke="#101420" strokeWidth="3" />
    <ellipse cx="64" cy="60" rx="28" ry="20" fill="#FEF3C7" stroke="#101420" strokeWidth="2" />
    {/* Food items */}
    <circle cx="56" cy="57" r="9" fill="#F59E0B" stroke="#101420" strokeWidth="2" />
    <circle cx="72" cy="62" r="8" fill="#84CC16" stroke="#101420" strokeWidth="2" />
    <circle cx="64" cy="50" r="6" fill="#EF4444" stroke="#101420" strokeWidth="2" />
    {/* Location Pin */}
    <path d="M32 34 C32 25 46 25 46 34 C46 42 39 50 39 50 C39 50 32 42 32 34 Z" fill="#22C55E" stroke="#101420" strokeWidth="2.5" />
    <circle cx="39" cy="34" r="3" fill="#FFFFFF" />
    {/* Magnifying Glass */}
    <circle cx="88" cy="52" r="22" fill="#93C5FD" fillOpacity="0.45" stroke="#1E40AF" strokeWidth="5" />
    <circle cx="88" cy="52" r="22" stroke="#101420" strokeWidth="2" />
    <line x1="104" y1="68" x2="126" y2="90" stroke="#101420" strokeWidth="7" strokeLinecap="round" />
    <line x1="104" y1="68" x2="126" y2="90" stroke="#2454EE" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

export const ReserveIllustrationSvg: React.FC<{ className?: string }> = ({ className = 'w-32 h-24' }) => (
  <svg viewBox="0 0 150 110" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Ticket */}
    <path
      d="M24 32 H118 V46 C112 46 112 62 118 62 V76 H24 V62 C30 62 30 46 24 46 Z"
      fill="#FEF9C3"
      stroke="#101420"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    {/* Fork & Spoon circle */}
    <circle cx="71" cy="54" r="15" fill="#FDE047" stroke="#101420" strokeWidth="2.2" />
    <path d="M66 46 V62 M63 46 V52 C63 54 69 54 69 52 V46" stroke="#101420" strokeWidth="2" strokeLinecap="round" />
    <ellipse cx="77" cy="49" rx="3" ry="4" stroke="#101420" strokeWidth="2" />
    <line x1="77" y1="53" x2="77" y2="62" stroke="#101420" strokeWidth="2" strokeLinecap="round" />
    {/* Checkmark Badge */}
    <circle cx="116" cy="64" r="15" fill="#2454EE" stroke="#101420" strokeWidth="3" />
    <path d="M109 64 L114 69 L124 58" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CollectIllustrationSvg: React.FC<{ className?: string }> = ({ className = 'w-32 h-24' }) => (
  <svg viewBox="0 0 150 110" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Bag items sticking out */}
    <path d="M52 38 C49 26 60 22 66 34" fill="#84CC16" stroke="#101420" strokeWidth="2.5" />
    <rect x="68" y="23" width="16" height="20" rx="4" fill="#F59E0B" stroke="#101420" strokeWidth="2.5" />
    <circle cx="86" cy="35" r="9" fill="#EF4444" stroke="#101420" strokeWidth="2.5" />
    {/* Kraft Paper Bag */}
    <rect x="44" y="40" width="56" height="50" rx="6" fill="#FDE68A" stroke="#101420" strokeWidth="3" />
    <path d="M58 40 C58 29 86 29 86 40" stroke="#101420" strokeWidth="3" strokeLinecap="round" />
    {/* Leaf on bag */}
    <circle cx="72" cy="66" r="12" fill="#D9FF54" stroke="#101420" strokeWidth="2.2" />
    <path d="M68 70 Q72 60 77 62 Q75 71 68 70 Z" fill="#15803D" />
    {/* Map Pin */}
    <path d="M108 55 C108 46 122 46 122 55 C122 63 115 71 115 71 C115 71 108 63 108 55 Z" fill="#FFFFFF" stroke="#101420" strokeWidth="2.5" />
    <circle cx="115" cy="55" r="3" fill="#2454EE" />
  </svg>
);

export const FoodLoversPlateSvg: React.FC<{ className?: string }> = ({ className = 'w-36 h-24' }) => (
  <svg viewBox="0 0 170 110" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Fork left */}
    <path d="M24 30 V50 C24 54 32 54 32 50 V30 M28 30 V82" stroke="#101420" strokeWidth="3" strokeLinecap="round" />
    {/* Knife right */}
    <path d="M140 30 C147 34 147 52 140 56 V82" stroke="#101420" strokeWidth="3" strokeLinecap="round" />
    {/* Plate */}
    <circle cx="84" cy="56" r="38" fill="#FFFFFF" stroke="#101420" strokeWidth="3.2" />
    <circle cx="84" cy="56" r="28" fill="#F8FAFC" stroke="#101420" strokeWidth="2" />
    {/* Smiley Egg / Meal */}
    <circle cx="92" cy="56" r="15" fill="#FACC15" stroke="#101420" strokeWidth="2.5" />
    <circle cx="87" cy="54" r="2" fill="#101420" />
    <circle cx="97" cy="54" r="2" fill="#101420" />
    <path d="M88 60 Q92 64 96 60" stroke="#101420" strokeWidth="2.2" strokeLinecap="round" />
    <circle cx="66" cy="52" r="8" fill="#86EFAC" stroke="#101420" strokeWidth="2.2" />
    <circle cx="70" cy="67" r="7" fill="#FCA5A5" stroke="#101420" strokeWidth="2.2" />
  </svg>
);

export const StorefrontSvg: React.FC<{ className?: string; currency?: CurrencyCode }> = ({
  className = 'w-36 h-24',
  currency = 'PKR',
}) => (
  <svg viewBox="0 0 170 110" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Building */}
    <rect x="34" y="42" width="94" height="50" rx="4" fill="#FFFFFF" stroke="#101420" strokeWidth="3.2" />
    {/* Windows / Door */}
    <rect x="44" y="54" width="38" height="24" rx="3" fill="#FDE68A" stroke="#101420" strokeWidth="2.5" />
    <path d="M51 67 L57 61 L63 67 L69 61 L75 67" stroke="#101420" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="92" y="54" width="24" height="38" rx="2" fill="#C7A4FF" stroke="#101420" strokeWidth="2.5" />
    {/* Striped Awning */}
    <path d="M26 42 L36 22 H126 L136 42 Z" fill="#D9FF54" stroke="#101420" strokeWidth="3" strokeLinejoin="round" />
    <path d="M52 22 L48 42 M74 22 L72 42 M96 22 L98 42 M118 22 L122 42" stroke="#101420" strokeWidth="2.5" />
    {/* Coins */}
    <circle cx="130" cy="80" r="11" fill="#D9FF54" stroke="#101420" strokeWidth="2.8" />
    <text x="130" y="83.5" textAnchor="middle" fill="#101420" fontSize={currency === 'PKR' ? '9.5' : '12'} fontWeight="800">
      {currency === 'PKR' ? 'Rs' : '$'}
    </text>
  </svg>
);

export const PlanetEarthSvg: React.FC<{ className?: string }> = ({ className = 'w-36 h-24' }) => (
  <svg viewBox="0 0 170 110" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    {/* Globe */}
    <circle cx="85" cy="60" r="32" fill="#E0F2FE" stroke="#101420" strokeWidth="3.2" />
    {/* Continents */}
    <path d="M62 46 C70 42 78 48 75 58 C72 64 62 66 56 58 Z" fill="#84CC16" stroke="#101420" strokeWidth="2" />
    <path d="M90 42 C102 44 112 56 105 68 C97 76 86 72 86 60 Z" fill="#84CC16" stroke="#101420" strokeWidth="2" />
    <path d="M70 74 C76 70 86 74 84 84 C77 88 68 82 70 74 Z" fill="#84CC16" stroke="#101420" strokeWidth="2" />
    {/* Cute Face */}
    <circle cx="77" cy="58" r="2.2" fill="#101420" />
    <circle cx="93" cy="58" r="2.2" fill="#101420" />
    <path d="M80 65 Q85 69 90 65" stroke="#101420" strokeWidth="2.4" strokeLinecap="round" />
    {/* Sprout on top */}
    <path d="M85 28 V16" stroke="#101420" strokeWidth="3" strokeLinecap="round" />
    <path d="M85 20 C85 11 98 8 102 15 C98 22 89 22 85 20 Z" fill="#84CC16" stroke="#101420" strokeWidth="2.5" />
    <path d="M85 22 C85 14 73 12 70 18 C73 24 81 24 85 22 Z" fill="#D9FF54" stroke="#101420" strokeWidth="2.5" />
  </svg>
);
