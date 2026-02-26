export default function SearchToolbar({ query, onQueryChange, onClose, onNav, resultCount, currentIndex }) {
  return (
    <div className="search-toolbar active">
      <div className="search-input-group">
        <button onClick={onClose}><i className="ph ph-arrow-left"></i></button>
        <input 
          type="text" 
          placeholder="Search messages..." 
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          autoFocus
        />
      </div>
      <div className="search-nav">
        <span>{resultCount > 0 ? `${currentIndex + 1}/${resultCount}` : resultCount === 0 && query ? 'No matches' : ''}</span>
        <button onClick={() => onNav('up')}><i className="ph ph-caret-up"></i></button>
        <button onClick={() => onNav('down')}><i className="ph ph-caret-down"></i></button>
      </div>
    </div>
  );
}
