'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { BookOpen, Clock } from 'lucide-react';
import { blogApi, getApiFileUrl, type BlogPostItem } from '@/lib/api';

const topicLabels: Record<string, string> = {
  'SEO & Growth': 'SEO & Growth',
  'Analytics & Data': 'Analytics',
  'Content Strategy': 'Content',
};

const staff = { name: 'VELNORA Studio', role: '', avatar: '' };
const studioNotes: BlogPostItem[] = [
  {
    id: 'search-content-audit',
    category: 'SEO & Growth',
    title: 'What to check before writing your next SEO article',
    excerpt: 'Start with your existing pages. Find those that already get impressions for the topic, then check whether a stronger answer or a better internal link would help. Create a new page when it serves a different search intent.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1000&auto=format&fit=crop',
    author: staff,
    date: '',
  },
  {
    id: 'campaign-measurement',
    category: 'Analytics & Data',
    title: 'Choose one outcome before you launch a campaign',
    excerpt: 'Pick the action that tells you the campaign worked, such as qualified inquiries. Check that the form completion is recorded and use consistent campaign tags so you can connect the result back to the right channel.',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=800&auto=format&fit=crop',
    author: staff,
    date: '',
  },
  {
    id: 'reuse-content',
    category: 'Content Strategy',
    title: 'Build a week of content around one customer question',
    excerpt: 'Give the short answer in a social post, add an example in a newsletter, and use the recurring questions to shape a longer guide. Each format should give readers something useful on its own.',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800&auto=format&fit=crop',
    author: staff,
    date: '',
  },
];

function InsightCover({ source }: { source: string }) {
  const [failed, setFailed] = useState(false);
  const src = getApiFileUrl(source);
  return (
    <div className="agency-insight-cover">
      {source && !failed
        ? <Image src={src} alt="" fill unoptimized sizes="(max-width: 740px) 90vw, 45vw" onError={() => setFailed(true)} />
        : <BookOpen size={32} aria-hidden="true" />}
    </div>
  );
}

export default function Blog() {
  const [category, setCategory] = useState('');
  const [posts, setPosts] = useState<BlogPostItem[]>(studioNotes);

  useEffect(() => {
    let revision = 0;
    const load = async () => {
      const request = ++revision;
      try {
        const data = await blogApi.list();
        if (request !== revision) return;
        if (data?.length) {
          setPosts(data);
          return;
        }
      } catch {
        if (request !== revision) return;
      }

      try {
        const saved = JSON.parse(localStorage.getItem('velnora_blog_posts') || '[]');
        setPosts(Array.isArray(saved) && saved.length ? saved : studioNotes);
      } catch {
        setPosts(studioNotes);
      }
    };

    void load();
    window.addEventListener('velnora_blog_posts_changed', load);
    return () => {
      revision += 1;
      window.removeEventListener('velnora_blog_posts_changed', load);
    };
  }, []);

  const topics = [...new Set(posts.map((post) => post.category).filter(Boolean))];
  const active = topics.includes(category) ? category : '';
  const visible = active ? posts.filter((post) => post.category === active) : posts;

  return (
    <section id="blog" className="agency-section agency-insights" aria-labelledby="insights-title">
      <div className="agency-container">
        <div className="agency-section-intro agency-split" data-entrance="heading">
          <div>
            <p className="agency-label">Insights</p>
            <h2 id="insights-title" className="agency-heading">Ideas you can put to work.</h2>
          </div>
          <p>Practical notes on reaching the right audience, making better creative decisions, and measuring what works.</p>
        </div>

        {topics.length > 1 && (
          <div className="agency-filters" role="group" aria-label="Filter insights">
            <button type="button" aria-pressed={!active} onClick={() => setCategory('')}>All insights</button>
            {topics.map((topic) => (
              <button type="button" key={topic} aria-pressed={active === topic} onClick={() => setCategory(topic)}>
                {topicLabels[topic] || topic}
              </button>
            ))}
          </div>
        )}

        <div className="agency-insight-grid">
          {visible.map((post, index) => (
            <article key={post.id} data-entrance="media" className={index === 0 ? 'agency-insight-featured' : 'agency-insight-card'}>
              <InsightCover key={post.image} source={post.image} />
              <div className="agency-insight-copy">
                <div className="agency-insight-meta">
                  <span>{post.category}</span>
                  {(post.read_time || post.readTime) && <span><Clock size={14} aria-hidden="true" /> {post.read_time || post.readTime}</span>}
                </div>
                <h3>{post.title}</h3>
                <p>{post.excerpt}</p>
                {(post.author?.name || post.author_name || post.date) && (
                  <div className="agency-insight-byline">
                    <span>{post.author?.name || post.author_name}</span>
                    {post.date && <span>{post.date}</span>}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
