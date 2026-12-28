import { useState } from 'react';
import useApi from '../hooks/useApi';
import { post } from '../src/config/api';
import { Chips, Dialog, Load, PageHead, Pic } from './ui';

const readLikes = () => { try { return JSON.parse(localStorage.getItem('likedPhotos')) || []; } catch { return []; } };

export default function Gallery() {
  const photos = useApi('/api/gallery');
  const [category, setCategory] = useState('All');
  const [open, setOpen] = useState(null);
  const [counts, setCounts] = useState({});
  const [liked, setLiked] = useState(readLikes);

  const send = (id, action) => post(`/api/gallery/${id}/${action}`).then((c) => { setCounts((old) => ({ ...old, [id]: c })); return true; }).catch(() => false);
  const view = (photo) => { setOpen(photo); send(photo._id, 'view'); };
  const toggle = async (id) => {
    const has = liked.includes(id);
    if (!await send(id, has ? 'unlike' : 'like')) return;
    const next = has ? liked.filter((x) => x !== id) : [...liked, id];
    setLiked(next); localStorage.setItem('likedPhotos', JSON.stringify(next));
  };
  const count = open && { likes: open.likes || 0, views: open.views || 0, ...counts[open._id] };

  return (
    <>
      <PageHead sport="swimming" title="Gallery">Moments from matches, training and everything between.</PageHead>
      <section className="section wrap"><Load from={photos} empty="No photos yet.">{(list) => <>
        <div className="toolbar"><Chips label="Category" options={['All', ...new Set(list.map((p) => p.category))]} value={category} onChange={setCategory} /></div>
        <div className="photos">{list.filter((p) => category === 'All' || p.category === category).map((p) => <button className="photo" key={p._id} onClick={() => view(p)} aria-label={`View ${p.title}`}><Pic src={p.image} alt="" /><span className="cap">{p.title}</span></button>)}</div>
      </>}</Load></section>
      {open && <Dialog label={open.title} onClose={() => setOpen(null)}><Pic src={open.image} alt={open.title} /><div className="dialog-body stack"><h2>{open.title}</h2>{open.description && <p>{open.description}</p>}
        <div className="row"><button className="btn" aria-pressed={liked.includes(open._id)} onClick={() => toggle(open._id)}>{liked.includes(open._id) ? 'Liked' : 'Like'} ({count.likes})</button><span className="muted">{count.views} {count.views === 1 ? 'view' : 'views'}</span><button className="btn ghost" onClick={() => setOpen(null)}>Close</button></div></div></Dialog>}
    </>
  );
}
