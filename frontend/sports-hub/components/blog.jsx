import { Link } from 'react-router-dom';
import useApi from '../hooks/useApi';
import { sportKey } from '../src/sports';
import { Load, PageHead, Pic } from './ui';
import { formatDate } from '../src/format';

export default function Blog() {
  const news = useApi('/api/news');
  const facts = useApi('/api/funfacts');
  return (
    <>
      <PageHead sport="cricket" title="News">Updates from the clubs, plus a few things to say at half-time.</PageHead>
      <section className="section wrap"><Load from={news} empty="No news yet.">{(list) => <>
        <article className="lead"><div className="shot"><Pic src={list[0].image} alt="" /></div><div className="copy"><h2><Link to={`/blog/${list[0]._id}`}>{list[0].title}</Link></h2><p>{list[0].description}</p><p className="muted">{list[0].category}, {formatDate(list[0].date)}</p><Link className="btn" style={{ justifySelf: 'start' }} to={`/blog/${list[0]._id}`}>Read the story</Link></div></article>
        <div style={{ marginTop: '2.5rem' }}>{list.slice(1).map((n) => <article className="story" key={n._id}><div className="shot"><Pic src={n.image} alt="" /></div><div className="copy"><h3><Link to={`/blog/${n._id}`}>{n.title}</Link></h3><p>{n.description}</p><p className="muted">{n.category}, {formatDate(n.date)}</p></div></article>)}</div></>}</Load></section>
      <section className="section wrap"><h2 style={{ marginBottom: '1rem' }}>Did you know?</h2><Load from={facts}>{(list) => <ul className="facts">{list.map((f) => <li className="fact" key={f._id} data-sport={sportKey(f.category)}><h3>{f.title}</h3><p>{f.description}</p></li>)}</ul>}</Load></section>
    </>
  );
}
