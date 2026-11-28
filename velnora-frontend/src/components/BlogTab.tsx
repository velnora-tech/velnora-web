'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Plus, Search, Trash2, Edit3, Eye, Clock, Calendar, 
  Tag, User, Check, X, Image as ImageIcon, ExternalLink, RefreshCw 
} from 'lucide-react';

import { blogApi } from '@/lib/api';

export interface BlogPost {
  id: string;
  category: string;
  readTime: string;
  date: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  title: string;
  excerpt: string;
  image: string;
  accentColor?: string;
  badgeStyle?: string;
  tagIcon?: string;
}

export const INITIAL_POSTS: BlogPost[] = [
  {
    id: 'seo-year-2',
    category: 'SEO & Growth',
    readTime: '8 min read',
    date: 'Aug 16, 2026',
    author: {
      name: 'Alex Vance',
      role: 'Head of Growth',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    },
    title: 'Why Most SEO Strategies Fail in Year 2 (And How to Fix Yours)',
    excerpt: 'The graveyard of abandoned SEO campaigns is full of brands who treated it like a one-time project. Here is the sustainable framework that scales search revenue.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=800&auto=format&fit=crop',
    accentColor: 'from-purple-500 to-indigo-600',
    badgeStyle: 'bg-purple-500/20 text-purple-300 border-purple-400/30',
  },
  {
    id: 'ga4-migration-guide',
    category: 'Analytics & Data',
    readTime: '5 min read',
    date: 'Aug 12, 2026',
    author: {
      name: 'Elena Rostova',
      role: 'Data Architect',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?q=80&w=200&auto=format&fit=crop',
    },
    title: 'GA4 Is Now Mandatory: Everything Your Marketing Team Needs to Know',
    excerpt: 'Universal Analytics is officially deprecated. If you have not configured custom event parameters and attribution funnels, your team is flying blind.',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop',
    accentColor: 'from-cyan-500 to-teal-600',
    badgeStyle: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
  },
  {
    id: 'content-conversion-2026',
    category: 'Content Strategy',
    readTime: '6 min read',
    date: 'Aug 08, 2026',
    author: {
      name: 'Marcus Chen',
      role: 'Creative Director',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop',
    },
    title: 'The Content Formats That Actually Convert (Data From 50+ Enterprise Clients)',
    excerpt: 'After analyzing over 50+ client campaigns across B2B & SaaS, we identified clear winners. Long-form video storytelling and interactive carousels lead ROI.',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop',
    accentColor: 'from-pink-500 to-rose-600',
    badgeStyle: 'bg-pink-500/20 text-pink-300 border-pink-400/30',
  },
];

const PRESET_IMAGES = [
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=800&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?q=80&w=800&auto=format&fit=crop',
];

export default function BlogTab({ token }: { token?: string }) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<BlogPost | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    category: 'SEO & Growth',
    readTime: '5 min read',
    excerpt: '',
    image: PRESET_IMAGES[0],
    authorName: 'Alex Vance',
    authorRole: 'Head of Growth',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
  });

  // Fetch posts from API / fallback to localStorage
  const loadPosts = async () => {
    try {
      const data = await blogApi.list();
      if (Array.isArray(data) && data.length > 0) {
        const formatted: BlogPost[] = data.map((item: any) => ({
          id: String(item.id),
          category: item.category,
          readTime: item.read_time || item.readTime || '5 min read',
          date: item.date,
          author: {
            name: item.author?.name || item.author_name || 'VELNORA Team',
            role: item.author?.role || item.author_role || 'Growth Strategist',
            avatar: item.author?.avatar || item.author_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
          },
          title: item.title,
          excerpt: item.excerpt,
          image: item.image,
          badgeStyle: item.badge_style || item.badgeStyle || 'bg-purple-500/20 text-purple-300 border-purple-400/30',
        }));
        setPosts(formatted);
        localStorage.setItem('velnora_blog_posts', JSON.stringify(formatted));
        return;
      }
    } catch (e) {
      console.warn('Backend API blog list notice:', e);
    }

    const saved = localStorage.getItem('velnora_blog_posts');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPosts(parsed);
          return;
        }
      } catch (e) {
        // fallback
      }
    }
    setPosts(INITIAL_POSTS);
    localStorage.setItem('velnora_blog_posts', JSON.stringify(INITIAL_POSTS));
  };

  useEffect(() => {
    loadPosts();
  }, []);

  // Save posts to localStorage & dispatch sync event
  const savePostsToStorage = (updated: BlogPost[]) => {
    setPosts(updated);
    localStorage.setItem('velnora_blog_posts', JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('velnora_blog_posts_changed', { detail: updated }));
  };

  const handleOpenAddModal = () => {
    setEditingPost(null);
    setFormData({
      title: '',
      category: 'SEO & Growth',
      readTime: '5 min read',
      excerpt: '',
      image: PRESET_IMAGES[Math.floor(Math.random() * PRESET_IMAGES.length)],
      authorName: 'Alex Vance',
      authorRole: 'Head of Growth',
      authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop',
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (post: BlogPost) => {
    setEditingPost(post);
    setFormData({
      title: post.title,
      category: post.category,
      readTime: post.readTime,
      excerpt: post.excerpt,
      image: post.image,
      authorName: post.author.name,
      authorRole: post.author.role,
      authorAvatar: post.author.avatar,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this article?')) {
      if (token && !id.startsWith('post-')) {
        try {
          await blogApi.delete(token, id);
        } catch (e) {
          console.error('API delete post error:', e);
        }
      }
      const updated = posts.filter(p => p.id !== id);
      savePostsToStorage(updated);
    }
  };

  const handleResetDefaults = () => {
    if (confirm('Reset blog articles to default curated posts?')) {
      savePostsToStorage(INITIAL_POSTS);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.excerpt) return;

    let badgeStyle = 'bg-purple-500/20 text-purple-300 border-purple-400/30';
    if (formData.category.includes('Analytics')) badgeStyle = 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30';
    if (formData.category.includes('Content')) badgeStyle = 'bg-pink-500/20 text-pink-300 border-pink-400/30';
    if (formData.category.includes('AI')) badgeStyle = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30';

    const payload = {
      category: formData.category,
      read_time: formData.readTime,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      author_name: formData.authorName,
      author_role: formData.authorRole,
      author_avatar: formData.authorAvatar,
      title: formData.title,
      excerpt: formData.excerpt,
      image: formData.image,
      badge_style: badgeStyle,
    };

    if (token) {
      try {
        if (editingPost && !editingPost.id.startsWith('post-')) {
          await blogApi.update(token, editingPost.id, payload);
        } else {
          await blogApi.create(token, payload);
        }
        await loadPosts();
        window.dispatchEvent(new CustomEvent('velnora_blog_posts_changed'));
        setIsModalOpen(false);
        return;
      } catch (err) {
        console.warn('API save fallback to local storage:', err);
      }
    }

    if (editingPost) {
      // Update existing post
      const updated = posts.map(p => {
        if (p.id === editingPost.id) {
          return {
            ...p,
            title: formData.title,
            category: formData.category,
            readTime: formData.readTime,
            excerpt: formData.excerpt,
            image: formData.image,
            badgeStyle,
            author: {
              name: formData.authorName,
              role: formData.authorRole,
              avatar: formData.authorAvatar,
            },
          };
        }
        return p;
      });
      savePostsToStorage(updated);
    } else {
      // Create new post
      const newPost: BlogPost = {
        id: `post-${Date.now()}`,
        title: formData.title,
        category: formData.category,
        readTime: formData.readTime,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        excerpt: formData.excerpt,
        image: formData.image,
        badgeStyle,
        author: {
          name: formData.authorName,
          role: formData.authorRole,
          avatar: formData.authorAvatar,
        },
      };
      savePostsToStorage([newPost, ...posts]);
    }

    setIsModalOpen(false);
  };

  // Filter posts
  const filtered = posts.filter(p => {
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase()) || 
                          p.excerpt.toLowerCase().includes(search.toLowerCase()) ||
                          p.author.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8 relative">
      {/* Top Header */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel border border-white/12 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-bold uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Admin Article Management Studio</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            VELNORA Lab <span className="text-[#14B8A6]">Content Engine</span>
          </h2>
          <p className="text-xs text-gray-300 mt-1 max-w-xl font-medium">
            Publish, edit, and remove blog articles directly. All changes automatically sync to the public landing page in real-time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleResetDefaults}
            className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-gray-300 text-xs font-bold hover:text-white hover:bg-white/10 transition-all flex items-center gap-2 cursor-pointer"
            title="Reset to default curated articles"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-purple-900/40 hover:scale-105 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Article</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search articles by title, text, or author..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-purple-500/60"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          {['all', 'SEO & Growth', 'Analytics & Data', 'Content Strategy'].map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer border ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white border-purple-400 shadow-md'
                  : 'bg-white/5 text-gray-300 border-white/10 hover:text-white hover:bg-white/10'
              }`}
            >
              {cat === 'all' ? 'All Topics' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map(post => (
          <div
            key={post.id}
            className="glass-panel rounded-2xl border border-white/10 overflow-hidden flex flex-col justify-between group hover:border-purple-500/40 transition-all"
          >
            <div>
              {/* Header Image */}
              <div className="h-44 relative overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c0523] via-[#0c0523]/30 to-transparent" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border backdrop-blur-md ${post.badgeStyle || 'bg-purple-500/20 text-purple-300 border-purple-400/30'}`}>
                    {post.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white bg-black/60 backdrop-blur-md border border-white/20">
                    {post.readTime}
                  </span>
                </div>
              </div>

              {/* Body */}
              <div className="p-5 space-y-3">
                <div className="text-[10px] font-bold text-gray-400 flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 text-purple-400" />
                  <span>{post.date}</span>
                </div>

                <h3 className="text-base font-bold text-white line-clamp-2 leading-snug group-hover:text-purple-300 transition-colors">
                  {post.title}
                </h3>

                <p className="text-xs text-gray-300 line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>
            </div>

            {/* Footer & Actions */}
            <div className="p-5 pt-3 border-t border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src={post.author.avatar}
                  alt={post.author.name}
                  className="w-7 h-7 rounded-full object-cover border border-purple-400/30"
                />
                <div>
                  <div className="text-[11px] font-bold text-white leading-none">{post.author.name}</div>
                  <div className="text-[9px] text-gray-400">{post.author.role}</div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => handleOpenEditModal(post)}
                  className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Edit Article"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(post.id)}
                  className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                  title="Delete Article"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal for Add/Edit Article */}
      <AnimatePresence>
        {isModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
              onClick={() => setIsModalOpen(false)}
            />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="w-full max-w-2xl bg-[#0e0725] border border-purple-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 my-auto text-white dark-modal-override"
              >
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    <h3 className="text-lg font-black text-white">
                      {editingPost ? 'Edit Article' : 'Create New Article'}
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsModalOpen(false)}
                    className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSubmitForm} className="space-y-4">
                  {/* Title */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 mb-1.5">Article Title *</label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. 10 Proven Content Growth Hacks for 2026"
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* Category & Read Time */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1.5">Category</label>
                      <select
                        value={formData.category}
                        onChange={e => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#140b33] border border-white/15 text-xs text-white focus:outline-none focus:border-purple-500"
                      >
                        <option value="SEO & Growth">SEO & Growth</option>
                        <option value="Analytics & Data">Analytics & Data</option>
                        <option value="Content Strategy">Content Strategy</option>
                        <option value="AI & Automation">AI & Automation</option>
                        <option value="Brand Design">Brand Design</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1.5">Read Time</label>
                      <input
                        type="text"
                        value={formData.readTime}
                        onChange={e => setFormData({ ...formData, readTime: e.target.value })}
                        placeholder="e.g. 6 min read"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs text-white focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  {/* Excerpt */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 mb-1.5">Summary / Excerpt *</label>
                    <textarea
                      required
                      rows={3}
                      value={formData.excerpt}
                      onChange={e => setFormData({ ...formData, excerpt: e.target.value })}
                      placeholder="Brief overview of key findings or strategy takeaways..."
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs text-white focus:outline-none focus:border-purple-500"
                    />
                  </div>

                  {/* Image URL & Presets */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 mb-1.5">Cover Image URL</label>
                    <input
                      type="url"
                      value={formData.image}
                      onChange={e => setFormData({ ...formData, image: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/15 text-xs text-white focus:outline-none focus:border-purple-500 mb-2"
                    />

                    {/* Presets picker */}
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-bold text-gray-400">Presets:</span>
                      {PRESET_IMAGES.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setFormData({ ...formData, image: imgUrl })}
                          className={`w-7 h-7 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                            formData.image === imgUrl ? 'border-purple-400 ring-2 ring-purple-500/50 scale-110' : 'border-white/20 opacity-60 hover:opacity-100'
                          }`}
                        >
                          <img src={imgUrl} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Author Details */}
                  <div className="grid sm:grid-cols-3 gap-3 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1">Author Name</label>
                      <input
                        type="text"
                        value={formData.authorName}
                        onChange={e => setFormData({ ...formData, authorName: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1">Author Role</label>
                      <input
                        type="text"
                        value={formData.authorRole}
                        onChange={e => setFormData({ ...formData, authorRole: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-300 mb-1">Avatar Image URL</label>
                      <input
                        type="url"
                        value={formData.authorAvatar}
                        onChange={e => setFormData({ ...formData, authorAvatar: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Modal Actions */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-white/15 text-xs font-bold text-gray-300 hover:text-white hover:bg-white/5"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-purple-900/40 hover:scale-105"
                    >
                      {editingPost ? 'Update Article' : 'Publish Article'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
