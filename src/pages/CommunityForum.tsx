import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, ThumbsUp, Send, Users, ImagePlus, X, Pencil, Trash2, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface Reply {
  id: string;
  userId?: string | null;
  isLocalOwner?: boolean;
  author: string;
  content: string;
  createdAt: string;
}

interface ForumPost {
  id: string;
  userId?: string | null;
  isLocalOwner?: boolean;
  author: string;
  title: string;
  content: string;
  tag: string;
  imageUrl?: string | null;
  likes: number;
  createdAt: string;
  replies: Reply[];
}

const STORAGE_KEY = 'harvestia_community_posts_v1';

const INITIAL_POSTS: ForumPost[] = [
  {
    id: 'post-1',
    author: 'রহিম উদ্দিন (কৃষক, বগুড়া)',
    title: 'বোরো ধানে পাতা পোড়া রোগ হলে জৈবভাবে কী করা যায়?',
    content: 'আমার ধানের জমির কিছু পাতা আগা থেকে শুকিয়ে যাচ্ছে। রাসায়নিক ছাড়া প্রাথমিক কী ব্যবস্থা নেওয়া যায়?',
    tag: 'ধান চাষ',
    likes: 12,
    createdAt: '২ ঘণ্টা আগে',
    replies: [
      {
        id: 'rep-1',
        author: 'ড. করিম (কৃষি পরামর্শক)',
        content: 'জমির অতিরিক্ত পানি সরিয়ে ফেলুন এবং ইউরিয়া সার আপাতত বন্ধ রাখুন। ট্রাইকোডার্মা বা নিম তেল স্প্রে করতে পারেন।',
        createdAt: '১ ঘণ্টা আগে',
      },
    ],
  },
  {
    id: 'post-2',
    author: 'সুমাইয়া আক্তার (শিক্ষার্থী)',
    title: 'মালচিং পেপার ব্যবহারে সেচের পানি কতটা সাশ্রয় হয়?',
    content: 'টমেটো চাষে মালচিং ব্যবহার করে আমরা প্রায় ৪০% পানি সাশ্রয় করতে পেরেছি। অন্যদের অভিজ্ঞতা কেমন?',
    tag: 'টেকসই কৃষি',
    likes: 8,
    createdAt: 'গতকাল',
    replies: [],
  },
];

export default function CommunityForum() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [posts, setPosts] = useState<ForumPost[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as ForumPost[]) : INITIAL_POSTS;
    } catch {
      return INITIAL_POSTS;
    }
  });

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tag, setTag] = useState('সাধারণ');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editPostTitle, setEditPostTitle] = useState('');
  const [editPostContent, setEditPostContent] = useState('');
  const [editPostTag, setEditPostTag] = useState('');
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [editReplyContent, setEditReplyContent] = useState('');

  const myAuthorName = profile?.display_name || user?.email?.split('@')[0] || 'আপনি (Harvestia সদস্য)';

  const isOwner = (ownerUserId?: string | null, isLocalOwner?: boolean, authorName?: string) => {
    if (user?.id && ownerUserId) return user.id === ownerUserId;
    if (isLocalOwner) return true;
    if (!ownerUserId && authorName && (authorName === myAuthorName || authorName.startsWith('আপনি'))) {
      return true;
    }
    return false;
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = supabase as any;
        const { data: dbPosts, error } = await db
          .from('community_posts')
          .select('id, user_id, author_name, title, content, tag, image_url, likes, created_at, community_replies(id, user_id, author_name, content, created_at)')
          .order('created_at', { ascending: false })
          .limit(30);
        if (!error && Array.isArray(dbPosts) && dbPosts.length > 0 && active) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const mapped: ForumPost[] = dbPosts.map((p: any) => ({
            id: p.id,
            userId: p.user_id || null,
            author: p.author_name || 'Harvestia Member',
            title: p.title,
            content: p.content,
            tag: p.tag || 'সাধারণ',
            imageUrl: p.image_url || null,
            likes: p.likes ?? 0,
            createdAt: new Date(p.created_at).toLocaleDateString(),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            replies: Array.isArray(p.community_replies) ? p.community_replies.map((r: any) => ({
              id: r.id,
              userId: r.user_id || null,
              author: r.author_name || 'Harvestia Member',
              content: r.content,
              createdAt: new Date(r.created_at).toLocaleDateString(),
            })) : [],
          }));
          setPosts(mapped);
        }
      } catch {
        // Use localStorage fallback if table is not yet migrated or offline
      }
    })();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch {
      // ignore storage quota errors
    }
  }, [posts]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const authorName = profile?.display_name || user?.email?.split('@')[0] || 'আপনি (Harvestia সদস্য)';
    const newPost: ForumPost = {
      id: `post-${Date.now()}`,
      userId: user?.id || null,
      isLocalOwner: true,
      author: authorName,
      title: title.trim(),
      content: content.trim(),
      tag: tag.trim() || 'সাধারণ',
      imageUrl,
      likes: 0,
      createdAt: 'এইমাত্র',
      replies: [],
    };
    setPosts([newPost, ...posts]);
    setTitle('');
    setContent('');
    setImageUrl(null);

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const db = supabase as any;
      const { data } = await db
        .from('community_posts')
        .insert({
          user_id: user?.id || null,
          author_name: authorName,
          title: newPost.title,
          content: newPost.content,
          tag: newPost.tag,
          image_url: newPost.imageUrl || null,
        })
        .select('id')
        .single();
      if (data?.id) {
        setPosts((prev) => prev.map((p) => (p.id === newPost.id ? { ...p, id: data.id } : p)));
      }
    } catch {
      // Keep local post if offline or unauthenticated
    }
  };

  const handleLike = async (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    if (user && /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(postId)) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data, error } = await (supabase as any).rpc('like_community_post', {
          p_post_id: postId,
        });
        if (error) throw error;
        if (typeof data !== 'number') throw new Error('Invalid like response');
        setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likes: data } : p)));
      } catch {
        toast({
          title: 'Like could not be saved',
          description: 'Please try again.',
          variant: 'destructive',
        });
      }
      return;
    }

    setPosts((prev) => prev.map((p) =>
      p.id === postId ? { ...p, likes: p.likes + 1 } : p
    ));
  };

  const handleReply = async (postId: string) => {
    const text = (replyText[postId] || '').trim();
    if (!text) return;
    const authorName = profile?.display_name || user?.email?.split('@')[0] || 'আপনি';
    const tempReplyId = `rep-${Date.now()}`;
    setPosts(
      posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              replies: [
                ...p.replies,
                {
                  id: tempReplyId,
                  userId: user?.id || null,
                  isLocalOwner: true,
                  author: authorName,
                  content: text,
                  createdAt: 'এইমাত্র',
                },
              ],
            }
          : p
      )
    );
    setReplyText({ ...replyText, [postId]: '' });

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('community_replies')
        .insert({
          post_id: postId,
          user_id: user?.id || null,
          author_name: authorName,
          content: text,
        })
        .select('id')
        .single();
      if (data?.id) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, replies: p.replies.map((r) => (r.id === tempReplyId ? { ...r, id: data.id } : r)) }
              : p
          )
        );
      }
    } catch {
      // ignore if local-only post
    }
  };

  const startEditPost = (post: ForumPost) => {
    setEditingPostId(post.id);
    setEditPostTitle(post.title);
    setEditPostContent(post.content);
    setEditPostTag(post.tag);
  };

  const saveEditPost = async (postId: string) => {
    if (!editPostTitle.trim() || !editPostContent.trim()) return;
    const nextTitle = editPostTitle.trim();
    const nextContent = editPostContent.trim();
    const nextTag = editPostTag.trim() || 'সাধারণ';
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, title: nextTitle, content: nextContent, tag: nextTag } : p))
    );
    setEditingPostId(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from('community_posts')
        .update({ title: nextTitle, content: nextContent, tag: nextTag })
        .eq('id', postId);
    } catch {
      // ignore if local-only
    }
  };

  const deletePost = async (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('community_posts').delete().eq('id', postId);
    } catch {
      // ignore if local-only
    }
  };

  const startEditReply = (reply: Reply) => {
    setEditingReplyId(reply.id);
    setEditReplyContent(reply.content);
  };

  const saveEditReply = async (postId: string, replyId: string) => {
    if (!editReplyContent.trim()) return;
    const nextContent = editReplyContent.trim();
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, replies: p.replies.map((r) => (r.id === replyId ? { ...r, content: nextContent } : r)) }
          : p
      )
    );
    setEditingReplyId(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('community_replies').update({ content: nextContent }).eq('id', replyId);
    } catch {
      // ignore if local-only
    }
  };

  const deleteReply = async (postId: string, replyId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, replies: p.replies.filter((r) => r.id !== replyId) } : p
      )
    );
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('community_replies').delete().eq('id', replyId);
    } catch {
      // ignore if local-only
    }
  };

  return (
    <div className="container mx-auto max-w-4xl p-4 sm:p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
          <Users className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">কৃষক কমিউনিটি ফোরাম (Farmer Forum)</h1>
          <p className="text-sm text-muted-foreground">
            আপনার চাষাবাদের অভিজ্ঞতা, সমস্যা ও প্রশ্ন শেয়ার করুন এবং অন্যদের সাহায্য নিন
          </p>
        </div>
      </div>

      {/* Create Post */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">নতুন প্রশ্ন বা অভিজ্ঞতা লিখুন</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreatePost} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                placeholder="শিরোনাম (যেমন: আলুর মড়ক রোগ)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="sm:col-span-2"
              />
              <Input
                placeholder="বিষয়/ট্যাগ (যেমন: আলু, সেচ)"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>
            <Textarea
              placeholder="বিস্তারিত লিখুন..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
            />
            {imageUrl && (
              <div className="relative inline-block">
                <img src={imageUrl} alt="Post attachment" className="max-h-40 rounded-lg border object-cover" />
                <button
                  type="button"
                  onClick={() => setImageUrl(null)}
                  className="absolute -top-2 -right-2 rounded-full bg-destructive text-destructive-foreground p-1 shadow"
                  title="ছবি সরান"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" disabled={!title.trim() || !content.trim()}>
                <Send className="h-4 w-4 mr-2" /> পোস্ট করুন
              </Button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer hover:bg-muted">
                <ImagePlus className="h-4 w-4 text-primary" />
                <span>ছবি যোগ করুন (ঐচ্ছিক)</span>
                <input type="file" accept="image/*" className="hidden" onChange={handleImagePick} />
              </label>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Posts List */}
      <div className="space-y-4">
        {posts.map((post) => (
          <Card key={post.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  {editingPostId === post.id ? (
                    <div className="space-y-2">
                      <div className="grid gap-2 sm:grid-cols-3">
                        <Input
                          value={editPostTitle}
                          onChange={(e) => setEditPostTitle(e.target.value)}
                          className="sm:col-span-2 h-8 text-sm"
                        />
                        <Input
                          value={editPostTag}
                          onChange={(e) => setEditPostTag(e.target.value)}
                          className="h-8 text-sm"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <CardTitle className="text-base">{post.title}</CardTitle>
                      <CardDescription className="text-xs mt-0.5">
                        {post.author} • {post.createdAt}
                      </CardDescription>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary">{post.tag}</Badge>
                  {isOwner(post.userId, post.isLocalOwner, post.author) && editingPostId !== post.id && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => startEditPost(post)}
                        title="পোস্ট এডিট করুন"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => deletePost(post.id)}
                        title="পোস্ট ডিলিট করুন"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {editingPostId === post.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={editPostContent}
                    onChange={(e) => setEditPostContent(e.target.value)}
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => saveEditPost(post.id)}>
                      <Check className="h-3.5 w-3.5 mr-1" /> সেভ করুন
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingPostId(null)}>
                      বাতিল
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-foreground/90 leading-relaxed">{post.content}</p>
              )}
              {post.imageUrl && (
                <img
                  src={post.imageUrl}
                  alt={post.title}
                  className="max-h-72 rounded-lg border object-contain bg-muted/20"
                />
              )}

              <div className="flex items-center gap-4 border-t pt-3">
                <Button variant="ghost" size="sm" onClick={() => handleLike(post.id)} className="h-8 px-2.5">
                  <ThumbsUp className="h-4 w-4 mr-1.5" /> {post.likes}
                </Button>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <MessageSquare className="h-4 w-4" /> {post.replies.length}টি উত্তর
                </span>
              </div>

              {post.replies.length > 0 && (
                <div className="space-y-2 pl-3 border-l-2 border-primary/20">
                  {post.replies.map((rep) => (
                    <div key={rep.id} className="rounded-md bg-muted/50 p-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium text-foreground">
                          {rep.author} <span className="text-muted-foreground font-normal">• {rep.createdAt}</span>
                        </div>
                        {isOwner(rep.userId, rep.isLocalOwner, rep.author) && editingReplyId !== rep.id && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditReply(rep)}
                              className="p-1 text-muted-foreground hover:text-foreground"
                              title="কমেন্ট এডিট করুন"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteReply(post.id, rep.id)}
                              className="p-1 text-muted-foreground hover:text-destructive"
                              title="কমেন্ট ডিলিট করুন"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      {editingReplyId === rep.id ? (
                        <div className="flex gap-1.5 mt-1">
                          <Input
                            value={editReplyContent}
                            onChange={(e) => setEditReplyContent(e.target.value)}
                            className="h-7 text-xs"
                          />
                          <Button size="sm" className="h-7 px-2 text-xs" onClick={() => saveEditReply(post.id, rep.id)}>
                            সেভ
                          </Button>
                          <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => setEditingReplyId(null)}>
                            বাতিল
                          </Button>
                        </div>
                      ) : (
                        <p className="text-muted-foreground">{rep.content}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  placeholder="আপনার উত্তর লিখুন..."
                  value={replyText[post.id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [post.id]: e.target.value })}
                  className="h-9 text-sm"
                />
                <Button size="sm" variant="outline" onClick={() => handleReply(post.id)}>
                  উত্তর দিন
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
