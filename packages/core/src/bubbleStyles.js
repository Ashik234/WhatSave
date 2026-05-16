export const bubbleStyles = {
  default: {
    name: 'Default',
    description: 'Classic WhatsApp style',
    outgoing: {
      borderRadius: '0.5rem',
      borderTopRightRadius: '0',
    },
    incoming: {
      borderRadius: '0.5rem',
      borderTopLeftRadius: '0',
    }
  },
  rounded: {
    name: 'Rounded',
    description: 'Fully rounded bubbles',
    outgoing: {
      borderRadius: '1.5rem',
    },
    incoming: {
      borderRadius: '1.5rem',
    }
  },
  sharp: {
    name: 'Sharp',
    description: 'Square corners',
    outgoing: {
      borderRadius: '0.25rem',
    },
    incoming: {
      borderRadius: '0.25rem',
    }
  },
  minimal: {
    name: 'Minimal',
    description: 'Subtle rounded corners',
    outgoing: {
      borderRadius: '0.375rem',
    },
    incoming: {
      borderRadius: '0.375rem',
    }
  },
  ios: {
    name: 'iOS Style',
    description: 'Apple Messages inspired',
    outgoing: {
      borderRadius: '1.125rem',
      borderBottomRightRadius: '0.25rem',
    },
    incoming: {
      borderRadius: '1.125rem',
      borderBottomLeftRadius: '0.25rem',
    }
  },
  telegram: {
    name: 'Telegram',
    description: 'Telegram-like bubbles',
    outgoing: {
      borderRadius: '0.75rem',
      borderTopRightRadius: '0.75rem',
      borderBottomRightRadius: '0.125rem',
    },
    incoming: {
      borderRadius: '0.75rem',
      borderTopLeftRadius: '0.75rem',
      borderBottomLeftRadius: '0.125rem',
    }
  }
};

export const getBubbleStyle = (styleKey, isOutgoing) => {
  const style = bubbleStyles[styleKey] || bubbleStyles.default;
  return isOutgoing ? style.outgoing : style.incoming;
};
