import { useState, useEffect } from 'react';
import { X, Star, Trash2, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';

export default function SavedSearchesDrawer({ open, onClose, onSelectSearch }) {
  const [savedSearches, setSavedSearches] = useState([]);

  useEffect(() => {
    loadSavedSearches();
  }, [open]);

  const loadSavedSearches = () => {
    const saved = localStorage.getItem('savedSearches');
    if (saved) {
      setSavedSearches(JSON.parse(saved));
    }
  };

  const deleteSearch = (id) => {
    const updated = savedSearches.filter(s => s.id !== id);
    setSavedSearches(updated);
    localStorage.setItem('savedSearches', JSON.stringify(updated));
  };

  const handleSelectSearch = (search) => {
    onSelectSearch(search);
    onClose();
  };

  const formatFilters = (filters) => {
    const parts = [];
    if (filters.sender) parts.push(`Sender: ${filters.sender}`);
    if (filters.dateFrom) parts.push(`From: ${new Date(filters.dateFrom).toLocaleDateString()}`);
    if (filters.dateTo) parts.push(`To: ${new Date(filters.dateTo).toLocaleDateString()}`);
    if (filters.mediaOnly) parts.push('Media only');
    if (filters.hasLinks) parts.push('Has links');
    return parts.length > 0 ? parts.join(' • ') : 'No filters';
  };

  return (
    <Drawer open={open} onOpenChange={onClose}>
      <DrawerContent>
        <DrawerHeader className="border-b border-gray-700">
          <div className="flex items-center justify-between">
            <DrawerTitle className="flex items-center gap-2">
              <Star size={20} className="text-primary" />
              Saved Searches
            </DrawerTitle>
            <DrawerClose asChild>
              <Button variant="ghost" size="icon" className="text-gray-400 hover:text-gray-200">
                <X size={20} />
              </Button>
            </DrawerClose>
          </div>
        </DrawerHeader>

        <div className="p-4 overflow-y-auto max-h-[70vh]">
          {savedSearches.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Search size={48} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">No saved searches yet</p>
              <p className="text-xs mt-1">Save frequently used searches for quick access</p>
            </div>
          ) : (
            <div className="space-y-2">
              {savedSearches.map((search) => (
                <div
                  key={search.id}
                  className="bg-bg-sidebar border border-gray-700 rounded-lg p-3 hover:border-primary/50 transition-colors group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      onClick={() => handleSelectSearch(search)}
                      className="flex-1 text-left"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-gray-200">
                          {search.name}
                        </span>
                      </div>
                      {search.query && (
                        <div className="text-sm text-gray-400 mb-1">
                          Query: "{search.query}"
                        </div>
                      )}
                      <div className="text-xs text-gray-500">
                        {formatFilters(search.filters)}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        Saved {new Date(search.createdAt).toLocaleDateString()}
                      </div>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteSearch(search.id)}
                      className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8"
                      title="Delete saved search"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
