/**
 * Theme Configuration
 * Defines all color schemes with dark and light mode variants
 */

// Required color tokens for each mode
const REQUIRED_TOKENS = [
  'bgMain', 'bgSidebar', 'bgHeader', 'bgInput',
  'msgIn', 'msgOut', 'systemMsg',
  'textPrimary', 'textSecondary', 'border'
];

// Validate color format (hex, rgb, rgba)
const isValidColor = (color) => {
  if (!color || typeof color !== 'string') return false;
  
  // Hex color: #RGB or #RRGGBB or #RRGGBBAA
  const hexPattern = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;
  // RGB/RGBA: rgb(r,g,b) or rgba(r,g,b,a)
  const rgbPattern = /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\)$/;
  
  return hexPattern.test(color) || rgbPattern.test(color);
};

export const THEME_SCHEMES = {
  whatsapp: {
    name: 'WhatsApp',
    primary: '#00a884',
    dark: {
      bgMain: '#0b141a',
      bgSidebar: '#111b21',
      bgHeader: 'rgba(32, 44, 51, 0.95)',
      bgInput: '#2a3942',
      msgIn: '#202c33',
      msgOut: '#005c4b',
      systemMsg: '#182229',
      textPrimary: '#e9edef',
      textSecondary: '#8696a0',
      border: '#222d34'
    },
    light: {
      bgMain: '#dfd7cf',
      bgSidebar: '#ffffff',
      bgHeader: 'rgba(240, 242, 245, 0.95)',
      bgInput: '#ffffff',
      msgIn: '#ffffff',
      msgOut: '#d9fdd3',
      systemMsg: '#ffffff',
      textPrimary: '#111b21',
      textSecondary: '#54656f',
      border: '#e9edef'
    }
  },
  telegram: {
    name: 'Telegram',
    primary: '#0088cc',
    dark: {
      bgMain: '#0e1621',
      bgSidebar: '#17212b',
      bgHeader: 'rgba(31, 45, 61, 0.95)',
      bgInput: '#2b5278',
      msgIn: '#182533',
      msgOut: '#2b5278',
      systemMsg: '#1a2633',
      textPrimary: '#e9edef',
      textSecondary: '#7e8e9c',
      border: '#1f2d3d'
    },
    light: {
      bgMain: '#d2dbe3',
      bgSidebar: '#ffffff',
      bgHeader: 'rgba(255, 255, 255, 0.95)',
      bgInput: '#ffffff',
      msgIn: '#ffffff',
      msgOut: '#e1f4fb',
      systemMsg: '#ffffff',
      textPrimary: '#000000',
      textSecondary: '#707579',
      border: '#d7e3ec'
    }
  },
  discord: {
    name: 'Discord',
    primary: '#5865f2',
    dark: {
      bgMain: '#36393f',
      bgSidebar: '#2f3136',
      bgHeader: 'rgba(54, 57, 63, 0.95)',
      bgInput: '#40444b',
      msgIn: '#40444b',
      msgOut: '#5865f2',
      systemMsg: '#36393f',
      textPrimary: '#dcddde',
      textSecondary: '#96989d',
      border: '#202225'
    },
    light: {
      bgMain: '#f2f3f5',
      bgSidebar: '#ffffff',
      bgHeader: 'rgba(255, 255, 255, 0.95)',
      bgInput: '#ffffff',
      msgIn: '#f2f3f5',
      msgOut: '#e0e3f8',
      systemMsg: '#f2f3f5',
      textPrimary: '#2e3338',
      textSecondary: '#5c5e66',
      border: '#e3e5e8'
    }
  },
  neutral: {
    name: 'Neutral',
    primary: '#6b7280',
    dark: {
      bgMain: '#111827',
      bgSidebar: '#1f2937',
      bgHeader: 'rgba(31, 41, 55, 0.95)',
      bgInput: '#374151',
      msgIn: '#1f2937',
      msgOut: '#374151',
      systemMsg: '#1f2937',
      textPrimary: '#f9fafb',
      textSecondary: '#9ca3af',
      border: '#374151'
    },
    light: {
      bgMain: '#f3f4f6',
      bgSidebar: '#ffffff',
      bgHeader: 'rgba(255, 255, 255, 0.95)',
      bgInput: '#ffffff',
      msgIn: '#ffffff',
      msgOut: '#e5e7eb',
      systemMsg: '#ffffff',
      textPrimary: '#111827',
      textSecondary: '#6b7280',
      border: '#e5e7eb'
    }
  }
};

export const DEFAULT_SCHEME = 'whatsapp';
export const STORAGE_KEY = 'theme-scheme';

// Validate theme configuration structure
const validateThemeConfig = () => {
  const errors = [];
  
  Object.entries(THEME_SCHEMES).forEach(([schemeKey, scheme]) => {
    // Check if scheme has name and primary
    if (!scheme.name) {
      errors.push(`Scheme "${schemeKey}" is missing name`);
    }
    if (!scheme.primary) {
      errors.push(`Scheme "${schemeKey}" is missing primary color`);
    } else if (!isValidColor(scheme.primary)) {
      errors.push(`Scheme "${schemeKey}" has invalid primary color: ${scheme.primary}`);
    }
    
    // Check dark and light modes
    ['dark', 'light'].forEach(mode => {
      if (!scheme[mode]) {
        errors.push(`Scheme "${schemeKey}" is missing ${mode} mode`);
        return;
      }
      
      // Check all required tokens
      REQUIRED_TOKENS.forEach(token => {
        if (!scheme[mode][token]) {
          errors.push(`Scheme "${schemeKey}" ${mode} mode is missing token: ${token}`);
        } else if (!isValidColor(scheme[mode][token])) {
          errors.push(`Scheme "${schemeKey}" ${mode} mode has invalid color for ${token}: ${scheme[mode][token]}`);
        }
      });
    });
  });
  
  if (errors.length > 0) {
    console.error('Theme configuration validation errors:', errors);
    if (process.env.NODE_ENV === 'development') {
      throw new Error(`Theme configuration is invalid:\n${errors.join('\n')}`);
    }
  }
  
  return errors.length === 0;
};

// Validate on module load (only in development)
if (process.env.NODE_ENV === 'development') {
  validateThemeConfig();
}
