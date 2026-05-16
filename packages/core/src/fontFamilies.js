export const fontFamilies = {
  system: {
    name: 'System',
    description: 'Native OS font',
    stack: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  inter: {
    name: 'Inter',
    description: 'Modern, neutral sans-serif',
    stack: '"Inter", system-ui, sans-serif',
  },
  roboto: {
    name: 'Roboto',
    description: 'Android default',
    stack: '"Roboto", "Helvetica Neue", Arial, sans-serif',
  },
  sfPro: {
    name: 'SF Pro',
    description: 'Apple-style',
    stack: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif',
  },
  serif: {
    name: 'Serif',
    description: 'Classic readable',
    stack: 'Georgia, "Times New Roman", serif',
  },
  mono: {
    name: 'Mono',
    description: 'Fixed-width',
    stack: '"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace',
  },
};

export const DEFAULT_FONT_FAMILY = 'system';
