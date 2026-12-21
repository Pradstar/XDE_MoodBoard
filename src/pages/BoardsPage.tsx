import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, imageSrc } from '../api';
import { Board } from '../types';
import { Plus, MoreVertical, Edit2, Trash2, Image } from 'lucide-react';

export default function BoardsPage() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBoard, setEditingBoard] = useState<Board | null>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchBoards = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await api.getBoards();
      setBoards(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBoards();
  }, []);

  const handleDelete = async (boardId: string) => {
    if (!confirm('Are you sure you want to delete this board? All pins will be lost.')) return;
    try {
      await api.deleteBoard(boardId);
      setBoards(boards.filter(b => b.id !== boardId));
      setMenuOpen(null);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Boards</h1>
          <p className="text-gray-500 mt-1">Organize your visual inspiration</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium shadow-sm"
        >
          <Plus className="w-5 h-5" />
          New Board
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {boards.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-200">
          <Image className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No boards yet</h3>
          <p className="text-gray-500 mb-6">Create your first board to start collecting artworks</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
          >
            <Plus className="w-5 h-5" />
            Create Board
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {boards.map(board => (
            <BoardCard
              key={board.id}
              board={board}
              menuOpen={menuOpen === board.id}
              onMenuToggle={() => setMenuOpen(menuOpen === board.id ? null : board.id)}
              onEdit={() => { setEditingBoard(board); setMenuOpen(null); }}
              onDelete={() => handleDelete(board.id)}
            />
          ))}
        </div>
      )}

      {showCreateModal && (
        <BoardModal
          onClose={() => setShowCreateModal(false)}
          onSave={async (title, description) => {
            // Errors propagate to the modal so they show next to the form
            const newBoard = await api.createBoard(title, description);
            setBoards(prev => [newBoard, ...prev]);
            setShowCreateModal(false);
          }}
        />
      )}

      {editingBoard && (
        <BoardModal
          board={editingBoard}
          onClose={() => setEditingBoard(null)}
          onSave={async (title, description) => {
            const updated = await api.updateBoard(editingBoard.id, { title, description });
            // PUT returns the bare board row, so keep the pin preview data we already have
            setBoards(prev => prev.map(b => b.id === updated.id ? { ...b, ...updated } : b));
            setEditingBoard(null);
          }}
        />
      )}
    </div>
  );
}

function BoardCard({ board, menuOpen, onMenuToggle, onEdit, onDelete }: {
  board: Board;
  menuOpen: boolean;
  onMenuToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-indigo-200 transition-all duration-200">
      <Link to={`/boards/${board.id}`} className="block">
        <div className="aspect-video bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center overflow-hidden">
          {board.cover_images && board.cover_images.length > 0 ? (
            <div className={`grid w-full h-full gap-0.5 ${board.cover_images.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {board.cover_images.slice(0, 4).map((src, i) => (
                <img key={i} src={imageSrc(src)} alt="" loading="lazy" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
              ))}
            </div>
          ) : (
            <Image className="w-12 h-12 text-indigo-300" />
          )}
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
            {board.title}
          </h3>
          {board.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{board.description}</p>
          )}
          <p className="text-xs text-gray-400 mt-2">
            {board.pin_count ?? 0} {board.pin_count === 1 ? 'pin' : 'pins'} · Created {new Date(board.created_at).toLocaleDateString()}
          </p>
        </div>
      </Link>
      <div className="relative">
        <button
          onClick={(e) => { e.preventDefault(); onMenuToggle(); }}
          className="absolute top-0 right-4 -translate-y-full p-1.5 rounded-lg bg-white/80 opacity-0 group-hover:opacity-100 hover:bg-gray-100 transition"
        >
          <MoreVertical className="w-4 h-4 text-gray-600" />
        </button>
        {menuOpen && (
          <div className="absolute top-1 right-4 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10 min-w-[140px]">
            <button
              onClick={onEdit}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <Edit2 className="w-4 h-4" />
              Edit
            </button>
            <button
              onClick={onDelete}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function BoardModal({ board, onClose, onSave }: {
  board?: Board;
  onClose: () => void;
  onSave: (title: string, description: string) => Promise<void>;
}) {
  const [title, setTitle] = useState(board?.title || '');
  const [description, setDescription] = useState(board?.description || '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (title.trim().length > 255) {
      setError('Title must be at most 255 characters');
      return;
    }
    setError('');
    setIsSaving(true);
    try {
      await onSave(title, description);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          {board ? 'Edit Board' : 'Create New Board'}
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="e.g., Summer Inspiration"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none"
              rows={3}
              placeholder="What's this board about?"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-2.5 px-4 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition font-medium"
            >
              {isSaving ? 'Saving...' : board ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
