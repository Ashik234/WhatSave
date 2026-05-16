import { Check } from 'lucide-react';

/**
 * ThemeSelector Component
 * Displays available color schemes with visual previews
 * @param {string} currentScheme - Currently active scheme key
 * @param {Function} onSchemeChange - Callback when scheme is selected
 * @param {Array} availableSchemes - Array of {key, name, primary} objects
 */
export default function ThemeSelector({ currentScheme, onSchemeChange, availableSchemes }) {
  if (!availableSchemes || availableSchemes.length === 0) {
    return (
      <div className="text-gray-400 text-sm text-center py-4">
        No themes available
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {availableSchemes.map((scheme) => {
        const isActive = currentScheme === scheme.key;
        
        return (
          <button
            key={scheme.key}
            onClick={() => onSchemeChange(scheme.key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSchemeChange(scheme.key);
              }
            }}
            className={`
              relative p-4 rounded-lg border-2 transition-all
              flex flex-col items-center justify-center gap-3
              min-h-[100px] cursor-pointer
              hover:scale-[1.02] hover:shadow-lg
              focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-bg-sidebar
              ${isActive 
                ? 'border-primary shadow-md' 
                : 'border-gray-700 hover:border-primary/50'
              }
            `}
            style={{
              focusRingColor: scheme.primary
            }}
            aria-label={`Select ${scheme.name} theme`}
            aria-pressed={isActive}
          >
            {/* Color Preview Circle */}
            <div
              className="w-10 h-10 rounded-full shadow-md transition-transform hover:scale-110"
              style={{ backgroundColor: scheme.primary }}
              aria-hidden="true"
            />
            
            {/* Scheme Name */}
            <div className="text-sm font-medium text-gray-200">
              {scheme.name}
            </div>

            {/* Active Indicator */}
            {isActive && (
              <div 
                className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ backgroundColor: scheme.primary }}
                aria-label="Currently selected"
              >
                <Check size={14} className="text-white" />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
