import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getNewsById } from '../../service/news.service';
import "../../CSS/news.css";
import "../../CSS/loading.css";

export default function NewsDetail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      const data = await getNewsById(id);
      if (mounted) setItem(data);
      setLoading(false);
    }
    if (id) load();
    return () => { mounted = false; };
  }, [id]);

  if (loading) return (
    <div className="loading-overlay">
      <div className="loading-spinner"></div>
      <p className="loading-text">Đang tải bài viết<span className="loading-dots"></span></p>
    </div>
  );
  if (!item) return <div style={{ padding: 20 }}>Article not found. <Link to="/news">Back to news</Link></div>;

  return (
    <div className="container" style={{ padding: '20px 0' }}>
      <Link to="/news" className="btn btn-sm btn-secondary mb-3">&larr; Back to news</Link>
      <h1>{item.title}</h1>
      <p className="text-muted">{item.author ? `By ${item.author}` : ''} {item.publishedAt ? ` - ${new Date(item.publishedAt).toLocaleDateString()}` : ''}</p>
  {item.image && <img className="news-hero-img" src={item.image} alt={item.title} loading="lazy" style={{ marginBottom: 20 }} />}
  <div className="news-detail-content" dangerouslySetInnerHTML={{ __html: item.content || item.description || '' }} />
    </div>
  );
}
