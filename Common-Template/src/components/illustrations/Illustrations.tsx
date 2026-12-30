import { useId } from 'react';
import { cn } from '../../lib/format';

export function AuthHeroIllustration({ className }: { className?: string }) {
  const id = `ah${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg
      viewBox="0 0 560 480"
      className={cn('h-auto w-full', className)}
      role="img"
      aria-label="Illustration of a city protected by a resilience shield during a cyclone"
    >
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="46%" r="55%">
          <stop offset="0" stopColor="#5eead4" stopOpacity=".42" />
          <stop offset=".5" stopColor="#3285f7" stopOpacity=".2" />
          <stop offset="1" stopColor="#3285f7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-shield`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3ddbd1" />
          <stop offset=".5" stopColor="#1d9ecb" />
          <stop offset="1" stopColor="#1c66e3" />
        </linearGradient>
        <linearGradient id={`${id}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".36" />
          <stop offset="1" stopColor="#ffffff" stopOpacity=".08" />
        </linearGradient>
        <linearGradient id={`${id}-pin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#0d908f" />
        </linearGradient>
        <pattern id={`${id}-dots`} width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="#ffffff" fillOpacity=".38" />
        </pattern>
        <filter id={`${id}-shadow`} x="-40%" y="-30%" width="180%" height="180%">
          <feDropShadow dx="0" dy="18" stdDeviation="17" floodColor="#031126" floodOpacity=".45" />
        </filter>
      </defs>

      <circle cx="280" cy="222" r="240" fill={`url(#${id}-glow)`} />
      <rect x="336" y="30" width="196" height="152" fill={`url(#${id}-dots)`} opacity=".55" />
      <rect x="22" y="286" width="150" height="150" fill={`url(#${id}-dots)`} opacity=".32" />

      <g style={{ transformOrigin: '280px 212px' }} className="svg-spin">
        <circle cx="280" cy="212" r="178" stroke="#ffffff" strokeOpacity=".12" strokeDasharray="3 11" />
        <circle cx="280" cy="212" r="140" stroke="#ffffff" strokeOpacity=".1" strokeDasharray="2 9" />
        <path
          d="M280 34A178 178 0 0 1 434 104"
          stroke="#5eead4"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeOpacity=".8"
        />
        <circle cx="434" cy="104" r="4.5" fill="#5eead4" />
      </g>
      <circle cx="280" cy="214" r="112" fill="#ffffff" fillOpacity=".035" />

      <ellipse cx="280" cy="408" rx="250" ry="42" fill="#041431" fillOpacity=".7" />

      <g opacity=".95">
        <rect x="104" y="318" width="42" height="84" rx="6" fill="#123264" />
        <rect x="138" y="292" width="54" height="110" rx="6" fill="#17417f" />
        <rect x="186" y="332" width="34" height="70" rx="5" fill="#0f2b58" />
        <rect x="214" y="304" width="46" height="98" rx="6" fill="#143a73" />
        <rect x="302" y="322" width="40" height="82" rx="6" fill="#123264" />
        <rect x="334" y="286" width="52" height="118" rx="6" fill="#17417f" />
        <rect x="380" y="330" width="38" height="74" rx="6" fill="#0f2b58" />
        <rect x="410" y="308" width="48" height="96" rx="6" fill="#143a73" />
        <g fill="#7dd3fc" fillOpacity=".55">
          <rect x="114" y="330" width="7" height="9" rx="1.5" />
          <rect x="128" y="330" width="7" height="9" rx="1.5" />
          <rect x="114" y="348" width="7" height="9" rx="1.5" />
          <rect x="128" y="348" width="7" height="9" rx="1.5" />
          <rect x="150" y="306" width="8" height="10" rx="1.5" />
          <rect x="166" y="306" width="8" height="10" rx="1.5" />
          <rect x="150" y="326" width="8" height="10" rx="1.5" />
          <rect x="166" y="326" width="8" height="10" rx="1.5" />
          <rect x="150" y="346" width="8" height="10" rx="1.5" />
          <rect x="166" y="346" width="8" height="10" rx="1.5" />
          <rect x="196" y="344" width="6" height="8" rx="1.5" />
          <rect x="208" y="344" width="6" height="8" rx="1.5" />
          <rect x="196" y="360" width="6" height="8" rx="1.5" />
          <rect x="226" y="318" width="7" height="9" rx="1.5" />
          <rect x="240" y="318" width="7" height="9" rx="1.5" />
          <rect x="226" y="338" width="7" height="9" rx="1.5" />
          <rect x="240" y="338" width="7" height="9" rx="1.5" />
          <rect x="313" y="334" width="7" height="9" rx="1.5" />
          <rect x="326" y="334" width="7" height="9" rx="1.5" />
          <rect x="313" y="352" width="7" height="9" rx="1.5" />
          <rect x="346" y="300" width="8" height="10" rx="1.5" />
          <rect x="362" y="300" width="8" height="10" rx="1.5" />
          <rect x="346" y="320" width="8" height="10" rx="1.5" />
          <rect x="362" y="320" width="8" height="10" rx="1.5" />
          <rect x="346" y="340" width="8" height="10" rx="1.5" />
          <rect x="362" y="340" width="8" height="10" rx="1.5" />
          <rect x="391" y="344" width="6" height="8" rx="1.5" />
          <rect x="403" y="344" width="6" height="8" rx="1.5" />
          <rect x="422" y="322" width="7" height="9" rx="1.5" />
          <rect x="438" y="322" width="7" height="9" rx="1.5" />
          <rect x="422" y="342" width="7" height="9" rx="1.5" />
          <rect x="438" y="342" width="7" height="9" rx="1.5" />
        </g>
      </g>

      <g className="animate-float-slow" style={{ animationDelay: '0.6s' }}>
        <rect
          x="26"
          y="36"
          width="188"
          height="52"
          rx="16"
          fill="#ffffff"
          fillOpacity=".09"
          stroke="#ffffff"
          strokeOpacity=".2"
        />
        <circle cx="54" cy="62" r="13" fill="#fb7185" fillOpacity=".22" stroke="#fda4af" strokeOpacity=".5" />
        <path d="M54 55.5 60.5 67H47.5L54 55.5Z" fill="none" stroke="#fecdd3" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M54 60v3" stroke="#fecdd3" strokeWidth="1.8" strokeLinecap="round" />
        <text x="76" y="59" fill="#ffffff" fontSize="11.5" fontWeight="700" letterSpacing=".07em">
          CYCLONE WATCH
        </text>
        <text x="76" y="74" fill="#a5f3fc" fontSize="10.5" fontWeight="500">
          Landfall expected in 18 hrs
        </text>
      </g>

      <g className="animate-float" style={{ animationDuration: '7s' }}>
        <ellipse cx="420" cy="88" rx="66" ry="34" fill={`url(#${id}-cloud)`} />
        <circle cx="382" cy="86" r="28" fill={`url(#${id}-cloud)`} />
        <circle cx="416" cy="64" r="36" fill={`url(#${id}-cloud)`} />
        <circle cx="454" cy="84" r="26" fill={`url(#${id}-cloud)`} />
        <g stroke="#7dd3fc" strokeWidth="2.6" strokeLinecap="round" strokeOpacity=".75">
          <path d="M392 112 385 131" />
          <path d="M414 114 407 133" />
          <path d="M484 108 477 127" />
        </g>
        <path d="M450 94 437 117h11l-7 21 22-29h-11l6-15Z" fill="#fbbf24" />
      </g>

      <path
        d="M164 190c26 22 34 36 58 48"
        stroke="#fda4af"
        strokeWidth="2"
        strokeDasharray="3 7"
        strokeLinecap="round"
        fill="none"
        opacity=".9"
      />
      <path
        d="M408 254c-26 8-42 0-58-8"
        stroke="#5eead4"
        strokeWidth="2"
        strokeDasharray="3 7"
        strokeLinecap="round"
        fill="none"
        opacity=".9"
      />

      <g filter={`url(#${id}-shadow)`}>
        <g className="animate-float" style={{ animationDuration: '6.5s' }}>
          <path
            d="M280 84 388 126v94c0 73-47 133-108 156-61-23-108-83-108-156v-94L280 84Z"
            fill={`url(#${id}-shield)`}
            stroke="#ffffff"
            strokeOpacity=".55"
            strokeWidth="2"
          />
          <path
            d="M280 104 368 138v81c0 61-38 114-88 135-50-21-88-74-88-135v-81l88-34Z"
            fill="#061c3d"
            fillOpacity=".28"
            stroke="#ffffff"
            strokeOpacity=".24"
            strokeWidth="1.5"
          />
          <path
            d="M218 232h32l16-38 24 82 18-50h34"
            fill="none"
            stroke="#ffffff"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="342" cy="226" r="5.5" fill="#fde68a" />
          <path d="M214 138c20-15 40-24 66-32" stroke="#ffffff" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>

      <g transform="translate(132 124)">
        <g className="animate-float-slow">
          <path
            d="M0 0c-20 0-36 16-36 36 0 28 36 58 36 58s36-30 36-58C36 16 20 0 0 0Z"
            fill="#fb7185"
            stroke="#ffffff"
            strokeOpacity=".35"
            strokeWidth="1.5"
          />
          <circle cx="0" cy="35" r="15" fill="#ffffff" fillOpacity=".94" />
          <path d="M0 28v14M-7 35h14" stroke="#e11d48" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      </g>

      <g transform="translate(442 214)">
        <g className="animate-float-slow" style={{ animationDelay: '1.4s' }}>
          <path
            d="M0 0c-18 0-33 15-33 33 0 26 33 53 33 53s33-27 33-53C33 15 18 0 0 0Z"
            fill={`url(#${id}-pin)`}
            stroke="#ffffff"
            strokeOpacity=".35"
            strokeWidth="1.5"
          />
          <circle cx="0" cy="33" r="14" fill="#ffffff" fillOpacity=".94" />
          <path d="M-7 34 0 27l7 7v8h-5v-5h-4v5h-5v-8Z" fill="#0f766e" />
        </g>
      </g>

      <g className="animate-float-slow" style={{ animationDelay: '0.2s' }}>
        <rect
          x="360"
          y="336"
          width="178"
          height="50"
          rx="16"
          fill="#ffffff"
          fillOpacity=".09"
          stroke="#ffffff"
          strokeOpacity=".2"
        />
        <circle cx="386" cy="361" r="12" fill="#2dd4bf" fillOpacity=".22" stroke="#5eead4" strokeOpacity=".5" />
        <path d="M380 361 386 355l6 6v7h-4v-5h-4v5h-4v-7Z" fill="#99f6e4" />
        <text x="406" y="358" fill="#ffffff" fontSize="10.5" fontWeight="700" letterSpacing=".06em">
          SHELTERS OPEN
        </text>
        <text x="406" y="373" fill="#a5f3fc" fontSize="10" fontWeight="500">
          Nearest shelter · 1.2 km
        </text>
      </g>

      <g className="animate-float-slow" style={{ animationDelay: '2s' }}>
        <circle cx="70" cy="238" r="3.2" fill="#5eead4" fillOpacity=".75" />
        <circle cx="500" cy="284" r="4" fill="#93c5fd" fillOpacity=".7" />
        <circle cx="206" cy="92" r="2.6" fill="#ffffff" fillOpacity=".55" />
        <path d="M512 170v10M507 175h10" stroke="#ffffff" strokeOpacity=".45" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M62 312v8M58 316h8" stroke="#5eead4" strokeOpacity=".55" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      <path
        d="M0 430c70-20 130 18 200 0s130-22 200 0 110 22 160 0v50H0Z"
        fill="#0b3d6b"
        fillOpacity=".78"
      />
      <path
        d="M0 446c80-18 140 20 220 0s140-20 220 2 80 16 120 0v32H0Z"
        fill="#0d6b83"
        fillOpacity=".65"
      />
      <path
        d="M0 460c90-14 160 14 250-2s150-14 220 4 70 10 90 2v16H0Z"
        fill="#14b4ae"
        fillOpacity=".45"
      />
      <g stroke="#ffffff" strokeOpacity=".22" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M42 436c10-6 18-6 28 0" />
        <path d="M468 442c10-6 18-6 28 0" />
        <path d="M244 456c12-7 22-7 34 0" />
      </g>
    </svg>
  );
}

export function DashboardHeroIllustration({ className }: { className?: string }) {
  const id = `dh${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg
      viewBox="0 0 380 220"
      className={cn('h-auto w-full', className)}
      role="img"
      aria-label="Live radar tracking a storm and response locations"
    >
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#5eead4" stopOpacity=".5" />
          <stop offset=".6" stopColor="#5eead4" stopOpacity=".12" />
          <stop offset="1" stopColor="#5eead4" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-sweep`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" stopOpacity=".65" />
          <stop offset="1" stopColor="#5eead4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-shield`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5eead4" />
          <stop offset="1" stopColor="#3285f7" />
        </linearGradient>
        <linearGradient id={`${id}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".38" />
          <stop offset="1" stopColor="#ffffff" stopOpacity=".1" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#031126" floodOpacity=".4" />
        </filter>
      </defs>

      <circle cx="226" cy="112" r="126" fill={`url(#${id}-glow)`} />
      <g stroke="#ffffff" strokeOpacity=".13" fill="none">
        <circle cx="226" cy="112" r="92" />
        <circle cx="226" cy="112" r="64" strokeDasharray="3 8" />
        <circle cx="226" cy="112" r="36" />
      </g>
      <g className="svg-spin" style={{ transformOrigin: '226px 112px', animationDuration: '16s' }}>
        <path d="M226 112 226 20A92 92 0 0 1 306 66Z" fill={`url(#${id}-sweep)`} />
        <circle cx="306" cy="66" r="3.5" fill="#5eead4" />
      </g>

      <g stroke="#ffffff" strokeOpacity=".24" strokeWidth="1.5" strokeDasharray="2 6" fill="none">
        <path d="M160 128c26-20 48-22 66-14" />
        <path d="M286 88c14 6 22 14 28 24" />
      </g>

      <g className="animate-float" style={{ animationDuration: '6.5s' }} filter={`url(#${id}-shadow)`}>
        <path
          d="M226 70 264 85v26c0 23-16 40-38 51-22-11-38-28-38-51V85l38-15Z"
          fill={`url(#${id}-shield)`}
          stroke="#ffffff"
          strokeOpacity=".45"
          strokeWidth="1.5"
        />
        <path
          d="M201 112h13l7-16 10 34 7-20h14"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      <g className="animate-float" style={{ animationDuration: '7s' }}>
        <ellipse cx="80" cy="66" rx="46" ry="24" fill={`url(#${id}-cloud)`} />
        <circle cx="54" cy="64" r="19" fill={`url(#${id}-cloud)`} />
        <circle cx="78" cy="48" r="25" fill={`url(#${id}-cloud)`} />
        <circle cx="104" cy="62" r="18" fill={`url(#${id}-cloud)`} />
        <g stroke="#7dd3fc" strokeWidth="2.2" strokeLinecap="round" strokeOpacity=".8">
          <path d="M60 84 56 97" />
          <path d="M78 86 74 99" />
          <path d="M112 82 108 95" />
        </g>
        <path d="M96 68 88 81h7l-4 12 13-17h-7l4-8Z" fill="#fbbf24" />
      </g>

      <g transform="translate(306 84)">
        <g className="animate-float-slow" style={{ animationDelay: '0.8s' }} filter={`url(#${id}-shadow)`}>
          <path
            d="M0 0c-13 0-24 11-24 24 0 19 24 39 24 39s24-20 24-39C24 11 13 0 0 0Z"
            fill="#fb7185"
            stroke="#ffffff"
            strokeOpacity=".4"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="24" r="10" fill="#ffffff" fillOpacity=".94" />
          <path d="M0 19v10M-5 24h10" stroke="#e11d48" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      </g>

      <g transform="translate(140 148)">
        <g className="animate-float-slow" style={{ animationDelay: '1.6s' }}>
          <path
            d="M0 0c-11 0-20 9-20 20 0 16 20 33 20 33s20-17 20-33C20 9 11 0 0 0Z"
            fill="#2dd4bf"
            stroke="#ffffff"
            strokeOpacity=".4"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="20" r="8.5" fill="#ffffff" fillOpacity=".94" />
          <path d="M-4 21 0 17l4 4v5h-3v-3h-2v3h-3v-5Z" fill="#0f766e" />
        </g>
      </g>

      <g className="animate-float-slow" style={{ animationDelay: '0.4s' }}>
        <rect
          x="278"
          y="164"
          width="88"
          height="30"
          rx="11"
          fill="#ffffff"
          fillOpacity=".1"
          stroke="#ffffff"
          strokeOpacity=".2"
        />
        <circle cx="295" cy="179" r="4" fill="#5eead4" />
        <text x="305" y="183" fill="#ffffff" fontSize="10.5" fontWeight="700" letterSpacing=".04em">
          LIVE FEED
        </text>
      </g>

      <g stroke="#ffffff" strokeOpacity=".2" strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M0 212c28-10 48 6 76-2s46-8 70 0 48 10 74 2 46-8 74 0 56 8 86-2" />
        <path d="M20 220c30-8 52 4 78-2s48-6 72 0 46 8 72 2 44-6 70 0" strokeOpacity=".12" />
      </g>
      <g fill="#ffffff" fillOpacity=".4">
        <circle cx="346" cy="42" r="2.5" />
        <circle cx="36" cy="134" r="2.5" />
        <circle cx="196" cy="30" r="2" />
      </g>
    </svg>
  );
}

export function EmptyIllustration({
  variant = 'box',
  className,
}: {
  variant?: 'box' | 'search' | 'shelter';
  className?: string;
}) {
  const id = `em${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg viewBox="0 0 240 170" className={cn('h-auto w-full', className)} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-blob`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#bae6fd" stopOpacity=".8" />
          <stop offset=".65" stopColor="#ccfbf1" stopOpacity=".55" />
          <stop offset="1" stopColor="#ccfbf1" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-main`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1c66e3" />
          <stop offset="1" stopColor="#14b4ae" />
        </linearGradient>
      </defs>
      <circle cx="120" cy="86" r="74" fill={`url(#${id}-blob)`} />
      <ellipse cx="120" cy="86" rx="98" ry="62" fill="none" stroke="#bfdbfe" strokeDasharray="4 8" />
      <circle cx="204" cy="50" r="5.5" fill="#5eead4" fillOpacity=".85" />
      <circle cx="36" cy="112" r="4" fill="#93c5fd" />
      <path d="M48 42v9M43.5 46.5h9" stroke="#60a5fa" strokeWidth="2" strokeLinecap="round" />
      <path d="M194 118v8M190 122h8" stroke="#2dd4bf" strokeWidth="2" strokeLinecap="round" />

      {variant === 'search' && (
        <g>
          <rect x="72" y="48" width="86" height="78" rx="14" fill="#ffffff" stroke="#bfdbfe" strokeWidth="2" />
          <rect x="88" y="68" width="46" height="7" rx="3.5" fill="#cbd5e1" />
          <rect x="88" y="84" width="54" height="7" rx="3.5" fill="#e2e8f0" />
          <rect x="88" y="100" width="34" height="7" rx="3.5" fill="#e2e8f0" />
          <circle cx="152" cy="110" r="20" fill="#ffffff" stroke={`url(#${id}-main)`} strokeWidth="5" />
          <path d="M166 124l14 14" stroke={`url(#${id}-main)`} strokeWidth="6.5" strokeLinecap="round" />
        </g>
      )}

      {variant === 'shelter' && (
        <g>
          <path d="M72 86 120 50l48 36v42a6 6 0 0 1-6 6H78a6 6 0 0 1-6-6V86Z" fill="#ffffff" stroke="#bfdbfe" strokeWidth="2" />
          <path d="M64 90 120 46l56 44" fill="none" stroke={`url(#${id}-main)`} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="104" y="96" width="32" height="38" rx="6" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" />
          <circle cx="129" cy="116" r="2.4" fill="#1c66e3" />
          <path d="M164 62c-5-6-14-3-14 4 0 7 14 14 14 14s14-7 14-14c0-7-9-10-14-4Z" fill="#fb7185" fillOpacity=".9" />
        </g>
      )}

      {variant === 'box' && (
        <g>
          <path d="M78 72 66 54h44l10 18" fill="#e0f2fe" stroke="#93c5fd" strokeWidth="2" strokeLinejoin="round" />
          <path d="M162 72l12-18h-44l-10 18" fill="#e0f2fe" stroke="#93c5fd" strokeWidth="2" strokeLinejoin="round" />
          <rect x="76" y="70" width="88" height="60" rx="12" fill="#ffffff" stroke="#bfdbfe" strokeWidth="2" />
          <rect x="76" y="70" width="88" height="18" rx="9" fill="#eff6ff" />
          <rect x="104" y="98" width="32" height="7" rx="3.5" fill={`url(#${id}-main)`} fillOpacity=".8" />
          <rect x="96" y="112" width="48" height="6" rx="3" fill="#e2e8f0" />
          <circle cx="170" cy="126" r="9" fill="#ccfbf1" stroke="#5eead4" strokeWidth="2" />
          <path d="M166.5 126l2.5 2.5 4.5-5" fill="none" stroke="#0d908f" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
