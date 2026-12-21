import { useState, useEffect, useCallback } from 'react';
import { api, imageSrc } from '../api';
import { Board, ArtworkResult } from '../types';
import { Search as SearchIcon, Plus, Check, Loader2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ArtworkResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [lastQuery, setLastQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [boards, setBoards] = useState<Board[]>([]);
  const [savingToBoard, setSavingToBoard] = useState<string | null>(null);
  const [savedItems, setSavedItems] = useState<Set<string>>(new Set());
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showBoardPicker, setShowBoardPicker] = useState<string | null>(null);

  const fetchBoards = async () => {
    try {
      const data = await api.getBoards();
      setBoards(data);
    } catch {
      // Silent fail for boards fetch
    }
  };

  useEffect(() => {
    fetchBoards();
  }, []);

  const performSearch = useCallback(async (searchQuery: string, searchPage: number) => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setError(null);
    try {
      const response = await api.searchArtworks(searchQuery, searchPage, 12);
      setResults(response.data);
      setTotalPages(response.total_pages);
      setTotal(response.total);
      setHasSearched(true);
    } catch (err: any) {
      setError(err.message);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setLastQuery(query);
    performSearch(query, 1);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    performSearch(lastQuery || query, newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveToBoard = async (boardId: string, artwork: ArtworkResult) => {
    setSavingToBoard(artwork.id.toString());
    setSaveError(null);
    try {
      await api.createPin(boardId, {
        external_id: artwork.id,
        title: artwork.title,
        artist: artwork.artist,
        image_url: artwork.image_url,
      });
      setSavedItems(prev => new Set([...prev, `${artwork.id}-${boardId}`]));
      setShowBoardPicker(null);
    } catch (err: any) {
      // 409 = already pinned to this board; reflect that in the UI too
      if (err.status === 409) {
        setSavedItems(prev => new Set([...prev, `${artwork.id}-${boardId}`]));
      }
      setSaveError(err.message);
    } finally {
      setSavingToBoard(null);
    }
  };

  const isSaved = (artworkId: number, boardId: string) => {
    return savedItems.has(`${artworkId}-${boardId}`);
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Search Artworks</h1>
        <p className="text-gray-500 mt-1">Find inspiration from the Art Institute of Chicago collection</p>
      </div>

      <form onSubmit={handleSearch} className="mb-8">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition text-lg"
              placeholder="Search for artworks... (e.g., cats, impressionism, Monet)"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || !query.trim()}
            className="px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium"
          >
            {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          <p className="text-red-700 text-sm">{error}</p>
          <button
            onClick={() => performSearch(lastQuery || query, page)}
            className="ml-auto text-red-700 underline text-sm shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {saveError && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
          <p className="text-amber-700 text-sm">{saveError}</p>
          <button onClick={() => setSaveError(null)} className="ml-auto text-amber-600 underline text-sm">dismiss</button>
        </div>
      )}

      {isSearching && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600 mx-auto mb-3" />
            <p className="text-gray-500">Searching artworks...</p>
          </div>
        </div>
      )}

      {!isSearching && hasSearched && !error && results.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
          <SearchIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
          <p className="text-gray-500">Try a different search term</p>
        </div>
      )}

      {!isSearching && results.length > 0 && (
        <>
          <p className="text-sm text-gray-500 mb-4">
            Showing {results.length} of {total.toLocaleString()} results
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {results.map(artwork => (
              <div key={artwork.id} className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-200">
                <div className="relative aspect-square overflow-hidden bg-gray-100">
                  <img
                    src={imageSrc(artwork.image_url)}
                    alt={artwork.title}
                    className="w-full h-full object-cover"
                    loading="lazy" referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" fill="%23f3f4f6"><rect width="400" height="400"/><text x="50%" y="50%" text-anchor="middle" fill="%239ca3af" font-size="14">Image unavailable</text></svg>';
                    }}
                  />
                </div>
                <div className="p-3">
                  <h4 className="font-medium text-gray-900 text-sm truncate" title={artwork.title}>
                    {artwork.title}
                  </h4>
                  <p className="text-xs text-gray-500 truncate mt-0.5">{artwork.artist}</p>
                  {artwork.date_display && (
                    <p className="text-xs text-gray-400 mt-0.5">{artwork.date_display}</p>
                  )}

                  <div className="mt-3 relative">
                    {showBoardPicker === artwork.id.toString() ? (
                      <div className="border border-gray-200 rounded-lg p-2 bg-gray-50">
                        <p className="text-xs font-medium text-gray-600 mb-2">Save to board:</p>
                        {boards.length === 0 ? (
                          <p className="text-xs text-gray-500">Create a board first</p>
                        ) : (
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {boards.map(board => (
                              <button
                                key={board.id}
                                onClick={() => handleSaveToBoard(board.id, artwork)}
                                disabled={isSaved(artwork.id, board.id) || savingToBoard === artwork.id.toString()}
                                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs text-left transition ${
                                  isSaved(artwork.id, board.id)
                                    ? 'bg-green-50 text-green-700'
                                    : 'hover:bg-indigo-50 text-gray-700 hover:text-indigo-700'
                                } disabled:opacity-50`}
                              >
                                {isSaved(artwork.id, board.id) ? (
                                  <Check className="w-3.5 h-3.5 text-green-600" />
                                ) : (
                                  <Plus className="w-3.5 h-3.5" />
                                )}
                                <span className="truncate">{board.title}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        <button
                          onClick={() => setShowBoardPicker(null)}
                          className="w-full text-center text-xs text-gray-500 hover:text-gray-700 mt-2 pt-2 border-t border-gray-200"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowBoardPicker(artwork.id.toString())}
                        disabled={savingToBoard === artwork.id.toString()}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition text-sm font-medium disabled:opacity-50"
                      >
                        {savingToBoard === artwork.id.toString() ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                        Save to board
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-8">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
                className="flex items-center gap-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <span className="text-sm text-gray-500">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
                className="flex items-center gap-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {!hasSearched && !isSearching && (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
          <div className="text-6xl mb-4">🎨</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Start searching</h3>
          <p className="text-gray-500 max-w-md mx-auto">
            Search the Art Institute of Chicago's collection of over 100,000 artworks. 
            Try searching for "impressionism", "cats", "landscape", or any artist name.
          </p>
        </div>
      )}
    </div>
  );
}
