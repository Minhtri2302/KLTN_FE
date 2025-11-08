import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getNewsList } from '../../service/news.service';
import "../../CSS/news.css";
import "../../CSS/loading.css";

export default function NewsList() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      const list = await getNewsList();
      if (mounted) setNews(list || []);
      setLoading(false);
    }
    load();
    return () => { mounted = false; };
  }, []);

  if (loading) return (
    <div className="loading-overlay">
      <div className="loading-spinner"></div>
      <p className="loading-text">Đang tải tin tức<span className="loading-dots"></span></p>
    </div>
  );
  if (!news || news.length === 0) return <div style={{ padding: 20 }}>No news found.</div>;

  return (
    <div className="container" style={{ padding: '20px 0' }}>
      <h2>News</h2>
      <div className="row">
        {news.map((item) => (
          <div key={item._id || item.id} className="col-md-6" style={{ marginBottom: 16 }}>
            <div className="card">
              {item.image && <img src={item.image} alt={item.title} className="card-img-top" style={{ maxHeight: 200, objectFit: 'cover' }} />}
              <div className="card-body">
                <h5 className="card-title">{item.title}</h5>
                <p className="card-text">{(item.content || '').slice(0, 150)}{(item.content || '').length > 150 ? '...' : ''}</p>
                <p className="card-text"><small className="text-muted">{item.author ? `By ${item.author}` : ''} {item.publishedAt ? ` - ${new Date(item.publishedAt).toLocaleDateString()}` : ''}</small></p>
                <p className="card-text"><small className="text-muted">👁️ {typeof item.views === 'number' ? item.views : 0} lượt xem</small></p>
                <Link to={`/news/${item._id || item.id}`} className="btn btn-primary">Read more</Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
