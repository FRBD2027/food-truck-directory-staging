import { useEffect, useState } from 'react';

function itemsFrom(images, legacy) {
  if (images.length) return images.map(image => ({
    key: image.url,
    url: image.url,
    alt: image.alt || 'Project photo',
    cover: image.is_cover === true || image.isCover === true,
  }));
  if (legacy?.src) return [{ key: legacy.src, url: legacy.src, alt: legacy.alt || 'Project photo', cover: true }];
  return [];
}

export default function ProjectGallery({ images = [], legacy = null }) {
  const items = itemsFrom(images, legacy);
  const coverIndex = Math.max(0, items.findIndex(item => item.cover));
  const [index, setIndex] = useState(coverIndex === -1 ? 0 : coverIndex);
  const [open, setOpen] = useState(false);
  const current = items[index] || items[0];

  useEffect(() => {
    if (!open) return undefined;
    function onKey(event) {
      if (event.key === 'Escape') setOpen(false);
      if (event.key === 'ArrowRight') setIndex(value => (value + 1) % items.length);
      if (event.key === 'ArrowLeft') setIndex(value => (value - 1 + items.length) % items.length);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items.length]);

  if (!current) return <div className="fallback">Project photos awaiting permission</div>;

  return <div className="project-gallery">
    <h2>Project gallery</h2>
    <button type="button" className="gallery-open" onClick={() => setOpen(true)}>
      <img className="gallery-main" src={current.url} alt={current.alt} width={1600} height={1200} />
    </button>
    <p className="help">Select a photo to enlarge it.</p>
    {items.length > 1 && <div className="gallery-thumbs">
      {items.map((item, itemIndex) => <button
        key={item.key}
        type="button"
        aria-pressed={itemIndex === index}
        onClick={() => setIndex(itemIndex)}
      >
        <img src={item.url} alt="" />
      </button>)}
    </div>}
    {open && <div className="lightbox" role="dialog" aria-modal="true" aria-label="Enlarged project photo">
      <button type="button" className="lightbox-close" onClick={() => setOpen(false)}>Close</button>
      <div className="lightbox-frame">
        {items.length > 1 && <button type="button" className="lightbox-nav" onClick={() => setIndex(value => (value - 1 + items.length) % items.length)}>Previous</button>}
        <img src={current.url} alt={current.alt} />
        {items.length > 1 && <button type="button" className="lightbox-nav" onClick={() => setIndex(value => (value + 1) % items.length)}>Next</button>}
      </div>
    </div>}
  </div>;
}
