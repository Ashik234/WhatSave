import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, ChevronUp, ChevronDown, SlidersHorizontal, Clock, X, Star, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import SavedSearchesDrawer from './SavedSearchesDrawer';

export default function SearchToolbar({ query, onQueryChange, onClose, onNav, resultCount, currentIndex, messages, onAdvancedSearch }) {
  const [showFilters, setShowFilters] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showSavedSearches, setShowSavedSearches] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [searchHistory, setSearchHistory] = useState([]);
  const [filters, setFilters] = useState({
    sender: '',
    dateFrom: '',
    dateTo: '',
    mediaOnly: false,
    hasLinks: false
  });
  const inputRef = useRef(null);

  // Load search history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('searchHistory');
    if (saved) {
      setSearchHistory(JSON.parse(saved));
    }
  }, []);

  // Save search to history
  const saveToHistory = (searchQuery) => {
    if (!searchQuery.trim() || searchQuery.length < 2) return;
    
    const newHistory = [
      searchQuery,
      ...searchHistory.filter(q => q !== searchQuery)
    ].slice(0, 10); // Keep only last 10 searches
    
    setSearchHistory(newHistory);
    localStorage.setItem('searchHistory', JSON.stringify(newHistory));
  };

  const handleQueryChange = (value) => {
    onQueryChange(value);
    if (value.length >= 2) {
      setShowHistory(false);
    }
  };

  const handleQuerySubmit = () => {
    if (query.trim()) {
      saveToHistory(query);
      setShowHistory(false);
    }
  };

  const handleHistorySelect = (historyQuery) => {
    onQueryChange(historyQuery);
    setShowHistory(false);
    inputRef.current?.focus();
  };

  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem('searchHistory');
  };

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onAdvancedSearch?.(query, newFilters);
  };

  const clearFilters = () => {
    const emptyFilters = {
      sender: '',
      dateFrom: '',
      dateTo: '',
      mediaOnly: false,
      hasLinks: false
    };
    setFilters(emptyFilters);
    onAdvancedSearch?.(query, emptyFilters);
  };

  const hasActiveFilters = filters.sender || filters.dateFrom || filters.dateTo || filters.mediaOnly || filters.hasLinks;

  // Get unique senders for dropdown
  const uniqueSenders = [...new Set(
    messages
      .filter(m => m.type === 'msg')
      .map(m => m.sender)
  )].sort();

  const saveCurrentSearch = () => {
    if (!searchName.trim()) return;

    const savedSearches = JSON.parse(localStorage.getItem('savedSearches') || '[]');
    const newSearch = {
      id: Date.now(),
      name: searchName.trim(),
      query: query,
      filters: filters,
      createdAt: new Date().toISOString()
    };

    savedSearches.push(newSearch);
    localStorage.setItem('savedSearches', JSON.stringify(savedSearches));
    
    setSearchName('');
    setShowSaveDialog(false);
  };

  const loadSavedSearch = (search) => {
    onQueryChange(search.query);
    setFilters(search.filters);
    onAdvancedSearch?.(search.query, search.filters);
  };

  return (
    <div className="bg-bg-header border-b border-gray-700 z-[19] animate-[slideDown_0.2s_ease]">
      {/* Main Search Bar */}
      <div className="h-[60px] flex items-center px-4 gap-4">
        <div className="flex-1 bg-bg-input h-10 rounded-lg flex items-center px-3 gap-2.5 relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-200 h-8 w-8"
          >
            <ArrowLeft size={20} />
          </Button>
          <input 
            ref={inputRef}
            type="text" 
            placeholder="Search messages..." 
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleQuerySubmit();
            }}
            onFocus={() => {
              if (searchHistory.length > 0 && !query) {
                setShowHistory(true);
              }
            }}
            autoFocus
            className="bg-transparent border-none flex-1 text-gray-200 text-sm outline-none"
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onQueryChange('')}
              className="text-gray-400 hover:text-gray-200 h-6 w-6"
            >
              <X size={16} />
            </Button>
          )}

          {/* Search History Dropdown */}
          {showHistory && searchHistory.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-bg-sidebar border border-gray-700 rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
              <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700">
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <Clock size={14} />
                  <span>Recent Searches</span>
                </div>
                <button
                  onClick={clearHistory}
                  className="text-xs text-gray-500 hover:text-gray-300"
                >
                  Clear
                </button>
              </div>
              {searchHistory.map((historyQuery, idx) => (
                <button
                  key={idx}
                  onClick={() => handleHistorySelect(historyQuery)}
                  className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-white/5 transition-colors"
                >
                  {historyQuery}
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowSavedSearches(true)}
          className="text-gray-400 hover:text-gray-200 h-8 w-8"
          title="Saved searches"
        >
          <Star size={20} />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowSaveDialog(!showSaveDialog)}
          className="text-gray-400 hover:text-gray-200 h-8 w-8"
          title="Save current search"
        >
          <Save size={20} />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          className={`h-8 w-8 ${hasActiveFilters ? 'text-primary' : 'text-gray-400 hover:text-gray-200'}`}
          title="Advanced filters"
        >
          <SlidersHorizontal size={20} />
        </Button>

        <div className="flex gap-1 items-center text-gray-400 text-sm whitespace-nowrap">
          <span>{resultCount > 0 ? `${currentIndex + 1}/${resultCount}` : resultCount === 0 && query ? 'No matches' : ''}</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNav('up')}
            disabled={resultCount === 0}
            className="text-gray-200 hover:bg-white/5 h-8 w-8 disabled:opacity-30"
          >
            <ChevronUp size={20} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNav('down')}
            disabled={resultCount === 0}
            className="text-gray-200 hover:bg-white/5 h-8 w-8 disabled:opacity-30"
          >
            <ChevronDown size={20} />
          </Button>
        </div>
      </div>

      {/* Save Search Dialog */}
      {showSaveDialog && (
        <div className="px-4 pb-3 border-t border-gray-700 bg-bg-sidebar/50 animate-[slideDown_0.2s_ease]">
          <div className="mt-3">
            <label className="text-xs text-gray-400 mb-1 block">Save this search as:</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveCurrentSearch();
                  if (e.key === 'Escape') setShowSaveDialog(false);
                }}
                placeholder="Enter search name..."
                autoFocus
                className="flex-1 bg-bg-input border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-primary"
              />
              <Button
                onClick={saveCurrentSearch}
                disabled={!searchName.trim()}
                className="bg-primary hover:bg-primary/90 text-white px-4"
              >
                Save
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowSaveDialog(false)}
                className="text-gray-400 hover:text-gray-200"
              >
                Cancel
              </Button>
            </div>
            <div className="text-xs text-gray-500 mt-2">
              {query && <span>Query: "{query}"</span>}
              {hasActiveFilters && <span className="ml-2">• With active filters</span>}
            </div>
          </div>
        </div>
      )}

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="px-4 pb-4 border-t border-gray-700 bg-bg-sidebar/50 animate-[slideDown_0.2s_ease]">
          <div className="grid grid-cols-2 gap-3 mt-3">
            {/* Sender Filter */}
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Sender</label>
              <select
                value={filters.sender}
                onChange={(e) => handleFilterChange('sender', e.target.value)}
                className="w-full bg-bg-input border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-primary"
              >
                <option value="">All senders</option>
                {uniqueSenders.map(sender => (
                  <option key={sender} value={sender}>{sender}</option>
                ))}
              </select>
            </div>

            {/* Date From */}
            <div>
              <label className="text-xs text-gray-400 mb-1 block">From Date</label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                className="w-full bg-bg-input border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-primary"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="text-xs text-gray-400 mb-1 block">To Date</label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                className="w-full bg-bg-input border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-200 outline-none focus:border-primary"
              />
            </div>

            {/* Media Only Toggle */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="mediaOnly"
                checked={filters.mediaOnly}
                onChange={(e) => handleFilterChange('mediaOnly', e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <label htmlFor="mediaOnly" className="text-sm text-gray-300 cursor-pointer">
                Media only
              </label>
            </div>

            {/* Links Only Toggle */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="hasLinks"
                checked={filters.hasLinks}
                onChange={(e) => handleFilterChange('hasLinks', e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              <label htmlFor="hasLinks" className="text-sm text-gray-300 cursor-pointer">
                Has links
              </label>
            </div>
          </div>

          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="mt-3 text-xs text-primary hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      )}

      {/* Saved Searches Drawer */}
      <SavedSearchesDrawer
        open={showSavedSearches}
        onClose={() => setShowSavedSearches(false)}
        onSelectSearch={loadSavedSearch}
      />
    </div>
  );
}
