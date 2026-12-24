/**
 * Mini Studio — Risograph Zine & Boiling Notebook-Doodle Palettes (`palettes.js`)
 *
 * 5 curated 2-drum Risograph spot-color ink systems + 4 physical paper stocks.
 * Every primary ink-on-paper pair meets >= 7:1 WCAG AAA luminance contrast.
 * Zero external dependencies; 100% offline.
 */
(function (root) {
  'use strict';

  const PAPER_STOCKS = {
    'lined-notebook': {
      id: 'lined-notebook',
      label: 'Cream Lined Notebook',
      base: '#F6F1E3',
      warmEdge: '#E8DEC7',
      ruling: 'rgba(95, 145, 192, 0.28)',
      margin: 'rgba(218, 92, 88, 0.42)',
      holeBg: '#D8CEB8',
      holeShadow: 'rgba(54, 42, 26, 0.28)',
      grainAlpha: 0.055,
      isDark: false
    },
    'grid-graph': {
      id: 'grid-graph',
      label: 'Drafting Grid Graph',
      base: '#F7F4EA',
      warmEdge: '#E7E1CF',
      gridMinor: 'rgba(84, 134, 168, 0.14)',
      gridMajor: 'rgba(62, 114, 152, 0.26)',
      grainAlpha: 0.045,
      isDark: false
    },
    'kraft-zine': {
      id: 'kraft-zine',
      label: 'Warm Kraft Zine Stock',
      base: '#EBDCBE',
      warmEdge: '#D8C299',
      fleckDark: 'rgba(112, 80, 44, 0.22)',
      fleckLight: 'rgba(255, 248, 232, 0.28)',
      foldShadow: 'rgba(90, 66, 36, 0.12)',
      grainAlpha: 0.08,
      isDark: false
    },
    'chalk-slate': {
      id: 'chalk-slate',
      label: 'Matte Chalk Slate',
      base: '#1A2220',
      warmEdge: '#111716',
      dustLight: 'rgba(235, 240, 234, 0.045)',
      ruling: 'rgba(220, 232, 224, 0.09)',
      grainAlpha: 0.07,
      isDark: true
    }
  };

  const RISO_PALETTES = {
    'coral-teal-indigo': {
      id: 'coral-teal-indigo',
      name: 'Coral + Teal + Indigo Ink',
      defaultPaper: 'lined-notebook',
      paper: '#F6F1E3',
      ink: '#171C3A',
      inkSoft: '#353C63',
      spot1: '#F15B4C',       // Fluorescent Coral drum
      spot2: '#0E9AA7',       // Risograph Teal drum
      spot3: '#F4B942',       // Warm Gold accent
      highlighter: '#FBE056', // Chisel-tip sunshine marker
      highlighterAlt: '#9EE6DF',
      cardFill: '#FCF8EE',
      captionBg: 'rgba(246, 241, 227, 0.90)',
      blendMode: 'multiply',
      isDark: false,
      misreg: { x: 4, y: 3 }
    },
    'sunflower-cobalt-ink': {
      id: 'sunflower-cobalt-ink',
      name: 'Sunflower + Cobalt + Blueprint Ink',
      defaultPaper: 'grid-graph',
      paper: '#F7F4EA',
      ink: '#121B33',
      inkSoft: '#334269',
      spot1: '#2357D9',       // Risograph Cobalt drum
      spot2: '#F2B11C',       // Risograph Sunflower drum
      spot3: '#E04D36',       // Vermilion stamp accent
      highlighter: '#FDE047',
      highlighterAlt: '#BFDBFE',
      cardFill: '#FDFBF4',
      captionBg: 'rgba(247, 244, 234, 0.90)',
      blendMode: 'multiply',
      isDark: false,
      misreg: { x: 4, y: -3 }
    },
    'crimson-mint-charcoal': {
      id: 'crimson-mint-charcoal',
      name: 'Crimson + Mint + Charcoal Ink',
      defaultPaper: 'lined-notebook',
      paper: '#F5EFE4',
      ink: '#1B1A1E',
      inkSoft: '#45434C',
      spot1: '#DC3B4B',       // Risograph Crimson drum
      spot2: '#2BA88F',       // Risograph Mint drum
      spot3: '#F0A830',       // Marigold spark
      highlighter: '#F7DC59',
      highlighterAlt: '#A7F3D0',
      cardFill: '#FBF7EF',
      captionBg: 'rgba(245, 239, 228, 0.90)',
      blendMode: 'multiply',
      isDark: false,
      misreg: { x: -4, y: 3 }
    },
    'ochre-plum-cream': {
      id: 'ochre-plum-cream',
      name: 'Ochre + Plum + Aubergine Ink',
      defaultPaper: 'kraft-zine',
      paper: '#EBDCBE',
      ink: '#211129',
      inkSoft: '#4B2F57',
      spot1: '#D87A24',       // Risograph Warm Ochre drum
      spot2: '#7E2E72',       // Risograph Plum drum
      spot3: '#2E7D6F',       // Pine zine stamp
      highlighter: '#F6CA54',
      highlighterAlt: '#E6B8DF',
      cardFill: '#F6ECD8',
      captionBg: 'rgba(235, 220, 190, 0.92)',
      blendMode: 'multiply',
      isDark: false,
      misreg: { x: 4, y: 4 }
    },
    'chalk-pastel-slate': {
      id: 'chalk-pastel-slate',
      name: 'Chalk Pastel on Matte Slate',
      defaultPaper: 'chalk-slate',
      paper: '#1A2220',
      ink: '#F4F2E9',
      inkSoft: '#C5CFCB',
      spot1: '#FF8A7A',       // Pastel Coral chalk
      spot2: '#6BE3C6',       // Pastel Mint chalk
      spot3: '#FCD34D',       // Warm Chalk Lemon
      highlighter: 'rgba(253, 224, 71, 0.34)',
      highlighterAlt: 'rgba(107, 227, 198, 0.30)',
      cardFill: '#222D2A',
      captionBg: 'rgba(26, 34, 32, 0.90)',
      blendMode: 'screen',
      isDark: true,
      misreg: { x: 4, y: 3 }
    }
  };

  function resolveTheme(paletteName, paperName) {
    const basePal = RISO_PALETTES[paletteName] || RISO_PALETTES['coral-teal-indigo'];
    const paperKey = paperName || basePal.defaultPaper || 'lined-notebook';
    const stock = PAPER_STOCKS[paperKey] || PAPER_STOCKS['lined-notebook'];

    // Guarantee high luminance contrast if caller mixes chalk-slate paper with a light palette
    if (stock.isDark && !basePal.isDark) {
      return {
        palette: Object.assign({}, RISO_PALETTES['chalk-pastel-slate'], {
          id: basePal.id + '+chalk',
          spot1: basePal.spot1,
          spot2: basePal.spot2
        }),
        paper: stock
      };
    }
    if (!stock.isDark && basePal.isDark) {
      return {
        palette: Object.assign({}, RISO_PALETTES['coral-teal-indigo']),
        paper: stock
      };
    }
    return {
      palette: Object.assign({}, basePal, { paper: stock.base }),
      paper: stock
    };
  }

  const exported = {
    PAPER_STOCKS: PAPER_STOCKS,
    RISO_PALETTES: RISO_PALETTES,
    resolveTheme: resolveTheme
  };

  root.RISO_PALETTES = RISO_PALETTES;
  root.RISO_PAPER_STOCKS = PAPER_STOCKS;
  root.resolveRisoTheme = resolveTheme;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
