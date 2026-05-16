import { X, Bookmark, Download, CheckSquare, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function BulkOperationsToolbar({ 
  selectedCount, 
  totalMessages,
  onSelectAll, 
  onDeselectAll, 
  onBulkBookmark, 
  onBulkExport, 
  onCancel 
}) {
  const allSelected = selectedCount === totalMessages;

  return (
    <div className="h-[60px] bg-primary/10 border-b border-primary/30 flex items-center px-4 gap-4 z-20 animate-[slideDown_0.2s_ease]">
      <Button
        variant="ghost"
        size="icon"
        onClick={onCancel}
        className="text-gray-200 hover:text-white hover:bg-white/10"
        title="Cancel selection"
      >
        <X size={20} />
      </Button>

      <div className="flex-1 flex items-center gap-3">
        <span className="text-primary font-medium">
          {selectedCount} selected
        </span>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={allSelected ? onDeselectAll : onSelectAll}
          className="text-primary hover:text-primary hover:bg-primary/20 h-8 px-3"
        >
          {allSelected ? (
            <>
              <Square size={16} className="mr-1.5" />
              Deselect All
            </>
          ) : (
            <>
              <CheckSquare size={16} className="mr-1.5" />
              Select All
            </>
          )}
        </Button>
      </div>

      <div className="flex gap-2">
        <Button
          onClick={onBulkBookmark}
          disabled={selectedCount === 0}
          className="bg-primary hover:bg-primary/90 text-white px-4 h-9 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Bookmark selected messages"
        >
          <Bookmark size={16} className="mr-1.5" />
          Bookmark ({selectedCount})
        </Button>

        <Button
          onClick={onBulkExport}
          disabled={selectedCount === 0}
          className="bg-primary hover:bg-primary/90 text-white px-4 h-9 disabled:opacity-50 disabled:cursor-not-allowed"
          title="Export selected messages"
        >
          <Download size={16} className="mr-1.5" />
          Export ({selectedCount})
        </Button>
      </div>
    </div>
  );
}
