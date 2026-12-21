import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api, imageSrc } from '../api';
import { Board, Pin } from '../types';
import { ArrowLeft, Edit2, Trash2, X, Check, MessageSquare, Plus } from 'lucide-react';

export default function BoardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [board, setBoard] = useState<Board | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingPin, setEditingPin] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const fetchData = async () => {
    if (!id) return;
    try {
      setIsLoading(true);
      setError(null);
      const [boardData, pinsData] = await Promise.all([
        api.getBoard(id),
        api.getPinsForBoard(id),
      ]);
      setBoard(boardData);
      setPins(pinsData);
    } catch (err: any) {
      // Someone else's board (403) or a missing one (404): go back to the list
      if (err.status === 403 || err.status === 404) {
        navigate('/boards', { replace: true });
        return;
      }
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleDeletePin = async (pinId: string) => {
    if (!confirm('Remove this pin from the board?')) return;
    try {
      await api.deletePin(pinId);
      setPins(prev => prev.filter(p => p.id !== pinId));
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveNote = async (pinId: string) => {
    if (noteText.length > 1000) {
      setError('Notes can be at most 1000 characters');
      return;
    }
    try {
      setSavingNote(true);
      const updated = await api.updatePinNote(pinId, noteText);
      setPins(prev => prev.map(p => p.id === pinId ? updated : p));
      setEditingPin(null);
      setNoteText('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingNote(false);
    }
  };

  const startEditing = (pin: Pin) => {
    setEditingPin(pin.id);
    setNoteText(pin.note);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">{error || 'Board not found'}</p>
        {error && (
          <button onClick={fetchData} className="text-indigo-600 hover:underline mt-2 mr-4">Try again</button>
        )}
        <Link to="/boards" className="text-indigo-600 hover:underline mt-2 inline-block">Back to boards</Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <Link to="/boards" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-indigo-600 mb-4 transition">
          <ArrowLeft className="w-4 h-4" />
          Back to boards
        </Link>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{board.title}</h1>
            {board.description && (
              <p className="text-gray-500 mt-1">{board.description}</p>
            )}
            <p className="text-sm text-gray-400 mt-2">
              {pins.length} {pins.length === 1 ? 'pin' : 'pins'}
            </p>
          </div>
          <Link
            to="/search"
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium shadow-sm"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Add Artworks</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
          <button onClick={() => setError(null)} className="ml-2 underline">dismiss</button>
        </div>
      )}

      {pins.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
          <MessageSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No pins yet</h3>
          <p className="text-gray-500 mb-6">Search for artworks and add them to this board</p>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
          >
            <Plus className="w-5 h-5" />
            Search Artworks
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {pins.map(pin => (
            <div key={pin.id} className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-200">
              <div className="relative aspect-square overflow-hidden bg-gray-100">
                <img
                  src={imageSrc(pin.image_url)}
                  alt={pin.title}
                  className="w-full h-full object-cover"
                  loading="lazy" referrerPolicy="no-referrer"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" fill="%23f3f4f6"><rect width="400" height="400"/><text x="50%" y="50%" text-anchor="middle" fill="%239ca3af" font-size="14">Image unavailable</text></svg>';
                  }}
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEditing(pin)}
                      className="p-2 bg-white rounded-full shadow-md hover:bg-indigo-50 transition"
                      title="Edit note"
                    >
                      <Edit2 className="w-4 h-4 text-gray-700" />
                    </button>
                    <button
                      onClick={() => handleDeletePin(pin.id)}
                      className="p-2 bg-white rounded-full shadow-md hover:bg-red-50 transition"
                      title="Remove pin"
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-3">
                <h4 className="font-medium text-gray-900 text-sm truncate">{pin.title}</h4>
                <p className="text-xs text-gray-500 truncate mt-0.5">{pin.artist}</p>
                {pin.note && (
                  <p className="text-xs text-indigo-600 mt-2 italic line-clamp-2">"{pin.note}"</p>
                )}
              </div>

              {editingPin === pin.id && (
                <div className="px-3 pb-3">
                  <div className="border border-indigo-200 rounded-lg p-2 bg-indigo-50/50">
                    <textarea
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      className="w-full text-sm border-0 bg-transparent outline-none resize-none"
                      rows={2}
                      placeholder="Add a note..."
                      autoFocus
                    />
                    <div className="flex justify-end gap-2 mt-2">
                      <button
                        onClick={() => { setEditingPin(null); setNoteText(''); }}
                        className="p-1 rounded hover:bg-gray-200 transition"
                      >
                        <X className="w-4 h-4 text-gray-500" />
                      </button>
                      <button
                        onClick={() => handleSaveNote(pin.id)}
                        disabled={savingNote}
                        className="p-1 rounded hover:bg-indigo-200 transition disabled:opacity-50"
                      >
                        <Check className="w-4 h-4 text-indigo-600" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
