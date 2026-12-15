import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Users, Plus, Pencil, Trash2, Search, Check, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface AdminPost {
  id: string;
  author_name: string;
  title: string;
  content: string;
  tag: string;
  likes: number;
  created_at: string;
}

const STORAGE_KEY = 'harvestia_community_posts_v1';

export default function CommunityAdmin() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [newTitle, setNewTitle] = useState('');
  const [newTag, setNewTag] = useState('ঘোষণা');
  const [newContent, setNewContent] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTag, setEditTag] = useState('');
  const [editContent, setEditContent] = useState('');

  const loadPosts = async () => {
    setLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from('community_posts')
        .select('id, author_name, title, content, tag, likes, created_at')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        setPosts(data);
        setLoading(false);
        return;
      }
    } catch {
      // fallback to localStorage
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const parsed = JSON.parse(saved) as any[];
        setPosts(
          parsed.map((p) => ({
            id: p.id,
            author_name: p.author || p.author_name || 'Member',
            title: p.title,
            content: p.content,
            tag: p.tag || 'সাধারণ',
            likes: p.likes ?? 0,
            created_at: p.createdAt || new Date().toISOString(),
          }))
        );
      }
    } catch {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    const payload = {
      user_id: user?.id || null,
      author_name: 'Admin Announcement',
      title: newTitle.trim(),
      content: newContent.trim(),
      tag: newTag.trim() || 'ঘোষণা',
    };
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('community_posts')
        .insert(payload)
        .select('*')
        .single();
      if (data) {
        setPosts((prev) => [data, ...prev]);
      } else {
        setPosts((prev) => [{ id: `post-${Date.now()}`, ...payload, likes: 0, created_at: new Date().toISOString() }, ...prev]);
      }
    } catch {
      setPosts((prev) => [{ id: `post-${Date.now()}`, ...payload, likes: 0, created_at: new Date().toISOString() }, ...prev]);
    }
    setNewTitle('');
    setNewContent('');
  };

  const startEdit = (post: AdminPost) => {
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditTag(post.tag);
    setEditContent(post.content);
  };

  const saveEdit = async (id: string) => {
    if (!editTitle.trim() || !editContent.trim()) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, title: editTitle.trim(), tag: editTag.trim(), content: editContent.trim() } : p
      )
    );
    setEditingId(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from('community_posts')
        .update({ title: editTitle.trim(), tag: editTag.trim(), content: editContent.trim() })
        .eq('id', id);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('community_posts').delete().eq('id', id);
    } catch {
      // ignore
    }
  };

  const filtered = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.author_name.toLowerCase().includes(search.toLowerCase()) ||
      p.tag.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Community Forum Moderation (CRUD)</h2>
            <p className="text-sm text-muted-foreground">Create announcements, edit, or remove any forum post</p>
          </div>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
          <Input
            placeholder="Search posts by title, author, tag..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.2fr)]">
      {/* Create Official Post */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="h-4 w-4" /> Create Official Announcement
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="Announcement title..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="sm:col-span-2"
              />
              <Input placeholder="Tag" value={newTag} onChange={(e) => setNewTag(e.target.value)} />
            </div>
            <Textarea
              placeholder="Write announcement details..."
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              rows={2}
            />
            <Button type="submit" disabled={!newTitle.trim() || !newContent.trim()}>
              Publish Post
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Posts Table / List */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">All Posts ({filtered.length})</CardTitle>
          <CardDescription>Full moderator control over community content</CardDescription>
        </CardHeader>
        <CardContent className="max-h-[75vh] space-y-3 overflow-y-auto">
          {loading ? (
            <p className="text-sm text-muted-foreground py-6 text-center">Loading posts...</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No posts found.</p>
          ) : (
            filtered.map((post) => (
              <div key={post.id} className="rounded-lg border p-4 space-y-2">
                {editingId === post.id ? (
                  <div className="space-y-2">
                    <div className="grid gap-2 sm:grid-cols-3">
                      <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="sm:col-span-2" />
                      <Input value={editTag} onChange={(e) => setEditTag(e.target.value)} />
                    </div>
                    <Textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={2} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => saveEdit(post.id)}>
                        <Check className="h-4 w-4 mr-1" /> Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>
                        <X className="h-4 w-4 mr-1" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[240px]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">{post.title}</span>
                        <Badge variant="secondary" className="text-xs">{post.tag}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{post.content}</p>
                      <div className="text-[11px] text-muted-foreground">
                        By {post.author_name} • Likes: {post.likes}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="outline" onClick={() => startEdit(post)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(post.id)}>
                        <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
