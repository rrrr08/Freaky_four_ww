import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import useApi from '../hooks/useApi';
import useTitle from '../hooks/useTitle';
import { formatDate } from '../src/format';
import { Load, Pic } from './ui';

const share = async (title) => {
  const url = window.location.href;
  try {
    if (navigator.share) await navigator.share({ title, url });
    else { await navigator.clipboard.writeText(url); toast.success('Link copied'); }
  } catch (error) { if (error.name !== 'AbortError') toast.error('Could not copy the link'); }
};

export default function Story() {
  const { id } = useParams();
  const story = useApi(`/api/news/${id}`);
  const news = useApi('/api/news');
  useTitle(story.data?.title);
  const more = (news.data || []).filter((n) => n._id !== id).slice(0, 3);
  return (
    <Load from={story}>{(s) => (
      <article className="article section">
        <header className="wrap"><p className="muted">{s.category}, {formatDate(s.date)}</p><h1>{s.title}</h1></header>
        <div className="wrap article-photo"><Pic src={s.image} alt="" /></div>
        <div className="wrap article-body stack"><p className="lede">{s.description}</p>{(s.content || '').split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
          <div className="row"><button className="btn ghost" onClick={() => share(s.title)}>Share</button><Link className="link" to="/blog">All news</Link></div></div>
        {more.length > 0 && <section className="wrap" style={{ marginTop: '4rem' }}><h2 style={{ marginBottom: '1.25rem' }}>More news</h2><Stories list={more} /></section>}
      </article>)}</Load>
  );
}

export const Stories = ({ list }) => (
  <div className="stories">{list.map((n) => <Link className="story-tile" key={n._id} to={`/blog/${n._id}`}><div className="shot"><Pic src={n.image} alt="" /></div><h3>{n.title}</h3><p className="muted">{n.category}, {formatDate(n.date)}</p></Link>)}</div>
);
