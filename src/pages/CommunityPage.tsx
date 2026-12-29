import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Plus, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';

type CommunityCategory = 'Linux' | 'Networking' | 'SOC' | 'Web Security' | 'Career' | 'Research';

interface CommunityReply {
  id: string;
  authorUid: string;
  authorName: string;
  body: string;
  createdAt: string;
}

interface CommunityPost {
  id: string;
  category: CommunityCategory;
  title: string;
  body: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  replies: CommunityReply[];
}

const CATEGORIES: CommunityCategory[] = [
  'Linux',
  'Networking',
  'SOC',
  'Web Security',
  'Career',
  'Research',
];

export function CommunityPage() {
  const { user, isAdmin } = useAuth();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [filterCat, setFilterCat] = useState<CommunityCategory | 'All'>('All');
  const [showNew, setShowNew] = useState(false);
  const [category, setCategory] = useState<CommunityCategory>('Linux');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadPosts = async () => {
    try {
      const res = await fetch('/api/community/posts');
      if (!res.ok) return;
      const data = (await res.json()) as { posts?: CommunityPost[] };
      setPosts(data.posts || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    void loadPosts();
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || busy) return;
    setError('');
    setBusy(true);
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ category, title, body }),
      });
      const data = (await res.json()) as { post?: CommunityPost; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not publish discussion.');
        return;
      }
      setTitle('');
      setBody('');
      setShowNew(false);
      await loadPosts();
    } catch {
      setError('Network error while publishing post.');
    } finally {
      setBusy(false);
    }
  };

  const handleReply = async (postId: string) => {
    if (!user) return;
    const text = (replyDrafts[postId] || '').trim();
    if (!text) return;
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ body: text }),
      });
      if (res.ok) {
        setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
        await loadPosts();
      }
    } catch {
      // ignore
    }
  };

  const handleDelete = async (postId: string) => {
    if (!user) return;
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        await loadPosts();
      }
    } catch {
      // ignore
    }
  };

  const visible = posts.filter((p) => filterCat === 'All' || p.category === filterCat);

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-screen">
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-5xl mx-auto px-6 py-14 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
              Division M // DRAQENOR Community
            </p>
            <h1 className="font-display text-4xl font-medium tracking-tight">
              Peer Discussion Board
            </h1>
            <p className="text-sm text-[#A9B8C5] max-w-2xl leading-relaxed">
              Ask lab questions, exchange defensive playbooks, collaborate on research, and review peer insights. Zero active flags or exam answers permitted.
            </p>
          </div>
          {user ? (
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showNew ? 'Cancel' : 'New Discussion'}</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold whitespace-nowrap"
            >
              Sign In to Post
            </Link>
          )}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-6">
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1.5 text-[11px] font-mono border cursor-pointer transition-colors ${
                filterCat === cat
                  ? 'bg-[#8BC7D8] text-[#080C12] border-[#8BC7D8] font-semibold'
                  : 'bg-[#121B25] text-[#A9B8C5] border-[#2A3946] hover:border-[#8BC7D8]/50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 border border-[#D97979]/50 bg-[#121B25] text-xs text-[#D97979]">
            {error}
          </div>
        )}

        {showNew && user && (
          <form onSubmit={handleCreate} className="border border-[#8BC7D8]/45 bg-[#121B25] p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  minLength={4}
                  maxLength={140}
                  placeholder="Concise topic summary"
                  className="w-full bg-[#080C12] border border-[#2A3946] px-3 py-2 text-xs text-[#F2F6F9] focus:border-[#8BC7D8] focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CommunityCategory)}
                  className="w-full bg-[#080C12] border border-[#2A3946] px-3 py-2 text-xs text-[#F2F6F9] focus:border-[#8BC7D8] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5] mb-1">
                Details
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                minLength={8}
                maxLength={2000}
                placeholder="Include commands tried, relevant context, or research notes..."
                className="w-full bg-[#080C12] border border-[#2A3946] p-3 text-xs text-[#F2F6F9] focus:border-[#8BC7D8] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer disabled:opacity-50"
            >
              {busy ? 'Publishing...' : 'Publish Discussion'}
            </button>
          </form>
        )}

        <div className="space-y-4">
          {visible.map((post) => {
            const canDelete = Boolean(user && (user.uid === post.authorUid || isAdmin));
            return (
              <article key={post.id} className="border border-[#2A3946] bg-[#121B25] p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px]">
                      <span className="text-[#8BC7D8] uppercase tracking-[0.14em]">{post.category}</span>
                      <span className="text-[#586B79]">•</span>
                      <span className="text-[#A9B8C5]">{post.authorName}</span>
                      <span className="text-[#586B79]">•</span>
                      <span className="text-[#586B79]">{new Date(post.createdAt).toLocaleDateString()}</span>
                    </div>
                    <h2 className="font-display text-xl font-medium text-[#F2F6F9]">
                      {post.title}
                    </h2>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(post.id)}
                      className="p-1.5 text-[#A9B8C5] hover:text-[#D97979] cursor-pointer"
                      aria-label="Delete discussion"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-[#C5D1DA] leading-relaxed whitespace-pre-wrap">
                  {post.body}
                </p>

                <div className="border-t border-[#2A3946]/70 pt-4 space-y-3">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-[#A9B8C5]">
                    <MessageSquare className="w-3.5 h-3.5 text-[#8BC7D8]" />
                    <span>{post.replies.length} Replies</span>
                  </div>
                  {post.replies.map((rep) => (
                    <div key={rep.id} className="border-l-2 border-[#8BC7D8]/40 pl-3 py-1 space-y-1">
                      <p className="font-mono text-[10px] text-[#8BC7D8]">
                        {rep.authorName}{' '}
                        <span className="text-[#586B79] ml-1">
                          {new Date(rep.createdAt).toLocaleTimeString()}
                        </span>
                      </p>
                      <p className="text-xs text-[#C5D1DA] whitespace-pre-wrap">{rep.body}</p>
                    </div>
                  ))}
                  {user && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={replyDrafts[post.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="Write a helpful reply..."
                        className="flex-1 bg-[#080C12] border border-[#2A3946] px-3 py-2 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleReply(post.id)}
                        className="inline-flex items-center gap-1 px-3.5 py-2 border border-[#8BC7D8]/50 text-[#8BC7D8] text-xs hover:bg-[#8BC7D8]/10 cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Reply</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        <p className="text-[11px] text-[#586B79] font-mono">
          Note: Community discussions are stored in active backend session memory pending long-term Firestore collection expansion.
        </p>
      </div>
    </div>
  );
}
