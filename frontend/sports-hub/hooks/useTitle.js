import { useEffect } from 'react';

const site = 'Campus Sports Hub';

/** Names the browser tab while the page is open. */
export default function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${site}` : site;
    return () => { document.title = site; };
  }, [title]);
}
