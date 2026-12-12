// Custom Sarry Streak Badge emblems for the 5 active STREAK_MILESTONES (3, 7, 30, 100, 365).
// Built in Sarry's flat-layered illustration style: zero dark outlines, depth from 2-3 warm
// layered tones + crisp white cutouts. 120x120 viewBox for sharp rendering at any size.

export type StreakMilestone = 3 | 7 | 30 | 100 | 365;

export const STREAK_BADGE_SVGS: Record<StreakMilestone, string> = {
  // 3 days: Emerald Pennant Shield — "First 3 days open & selling"
  3: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Outer soft mint halo -->
    <circle cx="60" cy="60" r="52" fill="#e5f5ec"/>
    <!-- Rounded shield base -->
    <path d="M60 14 L96 28 C98 29 99 31 99 33 V60 C99 83 82 99 60 107 C38 99 21 83 21 60 V33 C21 31 22 29 24 28 Z" fill="#145a37"/>
    <!-- Inner shield face -->
    <path d="M60 20 L91 32 V59 C91 79 77 92 60 99 C43 92 29 79 29 59 V32 Z" fill="#1b7f4b"/>
    <!-- Left-half subtle highlight -->
    <path d="M60 20 L29 32 V59 C29 79 43 92 60 99 Z" fill="#239359"/>
    <!-- Flag pole -->
    <rect x="44" y="34" width="5" height="48" rx="2.5" fill="#fffdf7"/>
    <circle cx="46.5" cy="33" r="4" fill="#f6b93b"/>
    <!-- Waving pennant flag -->
    <path d="M49 38 C59 34 69 42 82 37 L77 50 L82 61 C69 66 59 58 49 62 Z" fill="#f6b93b"/>
    <path d="M49 38 C59 34 69 42 82 37 L79 46 C68 50 58 44 49 47 Z" fill="#ffd266"/>
    <!-- Sparkle stars -->
    <path d="M77 70 L79 75 L84 77 L79 79 L77 84 L75 79 L70 77 L75 75 Z" fill="#fffdf7"/>
    <circle cx="38" cy="72" r="2.8" fill="#8fd0ab"/>
  </svg>`,

  // 7 days: Weekly Rosette Medal — "A full week of sales"
  7: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Twin ribbon tails -->
    <path d="M42 78 L30 110 L44 103 L52 112 L58 84 Z" fill="#145a37"/>
    <path d="M78 78 L90 110 L76 103 L68 112 L62 84 Z" fill="#1b7f4b"/>
    <!-- Scalloped rosette seal -->
    <circle cx="60" cy="54" r="42" fill="#e5f5ec"/>
    <path d="M60 12 L68 17 L77 15 L83 23 L92 24 L94 33 L101 38 L100 47 L104 54 L100 61 L101 70 L94 75 L92 84 L83 85 L77 93 L68 91 L60 96 L52 91 L43 93 L37 85 L28 84 L26 75 L19 70 L20 61 L16 54 L20 47 L19 38 L26 33 L28 24 L37 23 L43 15 L52 17 Z" fill="#1b7f4b"/>
    <!-- Inner gold ring -->
    <circle cx="60" cy="54" r="32" fill="#f6b93b"/>
    <circle cx="60" cy="54" r="28" fill="#145a37"/>
    <!-- Miniature calendar card -->
    <rect x="40" y="37" width="40" height="34" rx="7" fill="#fffdf7"/>
    <path d="M40 44 C40 40 43 37 47 37 H73 C77 37 80 40 80 44 V48 H40 Z" fill="#239359"/>
    <!-- Calendar binding rings -->
    <rect x="49" y="33" width="4" height="9" rx="2" fill="#f6b93b"/>
    <rect x="67" y="33" width="4" height="9" rx="2" fill="#f6b93b"/>
    <!-- Big crisp checkmark inside calendar -->
    <path d="M49 58 L57 65 L72 52" fill="none" stroke="#1b7f4b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  // 30 days: Sari-Sari Storefront Awning Crest — "A full month running strong"
  30: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Outer crest ring -->
    <circle cx="60" cy="60" r="52" fill="#e5f5ec"/>
    <circle cx="60" cy="60" r="46" fill="#1b7f4b"/>
    <circle cx="60" cy="60" r="40" fill="#faf7f0"/>
    <!-- Storefront body -->
    <rect x="29" y="48" width="62" height="40" rx="5" fill="#d9a566"/>
    <!-- Warm shop window -->
    <rect x="36" y="54" width="48" height="22" rx="4" fill="#145a37"/>
    <!-- Colorful mini goods on shelf -->
    <rect x="41" y="61" width="8" height="12" rx="2" fill="#f6b93b"/>
    <rect x="52" y="58" width="9" height="15" rx="2" fill="#e8710a"/>
    <rect x="64" y="60" width="8" height="13" rx="2" fill="#4cc285"/>
    <rect x="74" y="63" width="6" height="10" rx="2" fill="#fffdf7"/>
    <!-- Counter ledge -->
    <rect x="25" y="75" width="70" height="7" rx="3.5" fill="#9b6a3c"/>
    <!-- Classic striped sari-sari awning -->
    <path d="M24 44 L31 30 H89 L96 44 Z" fill="#1b7f4b"/>
    <!-- Awning stripes -->
    <path d="M38 30 L34 44 H47 L49 30 Z" fill="#fffdf7"/>
    <path d="M60 30 L60 44 H73 L71 30 Z" fill="#fffdf7"/>
    <!-- Awning scallops -->
    <circle cx="30" cy="44" r="6" fill="#1b7f4b"/>
    <circle cx="42" cy="44" r="6" fill="#f6b93b"/>
    <circle cx="54" cy="44" r="6" fill="#1b7f4b"/>
    <circle cx="66" cy="44" r="6" fill="#f6b93b"/>
    <circle cx="78" cy="44" r="6" fill="#1b7f4b"/>
    <circle cx="90" cy="44" r="6" fill="#f6b93b"/>
    <!-- Top star emblem -->
    <path d="M60 15 L62.5 21 L69 21.5 L64 25.5 L65.5 31.5 L60 28.2 L54.5 31.5 L56 25.5 L51 21.5 L57.5 21 Z" fill="#f6b93b"/>
  </svg>`,

  // 100 days: Golden Trophy Medallion — "100 days suki champion"
  100: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Warm gold halo -->
    <circle cx="60" cy="60" r="52" fill="#fdf0cf"/>
    <circle cx="60" cy="60" r="45" fill="#d48900"/>
    <circle cx="60" cy="60" r="40" fill="#f6b93b"/>
    <!-- Inner emerald medallion -->
    <circle cx="60" cy="60" r="34" fill="#145a37"/>
    <!-- Subtle radial burst -->
    <circle cx="60" cy="56" r="24" fill="#1b7f4b"/>
    <!-- Trophy handles -->
    <path d="M40 42 H33 C33 53 38 58 45 58" fill="none" stroke="#ffd266" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M80 42 H87 C87 53 82 58 75 58" fill="none" stroke="#d48900" stroke-width="4.5" stroke-linecap="round"/>
    <!-- Trophy cup -->
    <path d="M40 36 H80 V52 C80 63 71 70 60 70 C49 70 40 63 40 52 Z" fill="#f6b93b"/>
    <!-- Left highlight on cup -->
    <path d="M40 36 H60 V70 C49 70 40 63 40 52 Z" fill="#ffd266"/>
    <!-- Cup rim -->
    <rect x="37" y="33" width="46" height="6" rx="3" fill="#fffdf7"/>
    <!-- Stem & base -->
    <rect x="55" y="69" width="10" height="10" fill="#d48900"/>
    <rect x="44" y="78" width="32" height="7" rx="3.5" fill="#f6b93b"/>
    <rect x="40" y="83" width="40" height="6" rx="3" fill="#d48900"/>
    <!-- Star inside cup -->
    <path d="M60 44 L62.3 49.5 L68.2 50 L63.7 53.8 L65 59.5 L60 56.5 L55 59.5 L56.3 53.8 L51.8 50 L57.7 49.5 Z" fill="#fffdf7"/>
  </svg>`,

  // 365 days: Royal Crown Starburst Seal — "Full year legend"
  365: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <!-- Festive ribbon tails -->
    <path d="M42 82 L28 114 L43 107 L51 116 L58 88 Z" fill="#d48900"/>
    <path d="M78 82 L92 114 L77 107 L69 116 L62 88 Z" fill="#f6b93b"/>
    <!-- 12-point golden starburst -->
    <path d="M60 14 L67 24 L79 19 L81 31 L94 31 L90 43 L102 49 L93 58 L102 67 L90 73 L94 85 L81 85 L79 97 L67 92 L60 102 L53 92 L41 97 L39 85 L26 85 L30 73 L18 67 L27 58 L18 49 L30 43 L26 31 L39 31 L41 19 L53 24 Z" fill="#d48900"/>
    <circle cx="60" cy="58" r="34" fill="#f6b93b"/>
    <circle cx="60" cy="58" r="29" fill="#145a37"/>
    <circle cx="60" cy="58" r="24" fill="#1b7f4b"/>
    <!-- Royal 3-point crown -->
    <path d="M39 67 L35 45 L49 54 L60 39 L71 54 L85 45 L81 67 Z" fill="#f6b93b"/>
    <path d="M39 67 L35 45 L49 54 L60 39 V67 Z" fill="#ffd266"/>
    <!-- Crown band -->
    <rect x="39" y="66" width="42" height="7" rx="3.5" fill="#fffdf7"/>
    <!-- Crown jewels -->
    <circle cx="35" cy="44" r="3.5" fill="#fffdf7"/>
    <circle cx="60" cy="38" r="4" fill="#fffdf7"/>
    <circle cx="85" cy="44" r="3.5" fill="#fffdf7"/>
    <circle cx="60" cy="69.5" r="2.3" fill="#1b7f4b"/>
    <circle cx="49" cy="69.5" r="2" fill="#e8710a"/>
    <circle cx="71" cy="69.5" r="2" fill="#e8710a"/>
  </svg>`,
};
