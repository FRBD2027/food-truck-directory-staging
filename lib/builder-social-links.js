const platforms = [
  { key: 'facebook', label: 'Facebook', domains: ['facebook.com', 'fb.com'] },
  { key: 'instagram', label: 'Instagram', domains: ['instagram.com'] },
];

function safeProfileUrl(value, domains) {
  if (typeof value !== 'string') return null;

  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const matchesPlatform = domains.some(domain =>
    url.hostname === domain || url.hostname.endsWith('.' + domain)
  );
  if (url.protocol !== 'https:' || !matchesPlatform || url.username || url.password ||
      url.port || !url.pathname.split('/').some(Boolean)) return null;

  return url.href;
}

export default function BuilderSocialLinks({ socials }) {
  const links = platforms.flatMap(({ key, label, domains }) => {
    const href = safeProfileUrl(socials?.[key], domains);
    return href ? [{ key, label, href }] : [];
  });

  if (links.length === 0) return null;

  return (
    <ul aria-label="Builder social profiles" style={{
      display: 'flex', flexWrap: 'wrap', gap: '0.75rem',
      listStyle: 'none', margin: '0.75rem 0', padding: 0,
    }}>
      {links.map(({ key, label, href }) => (
        <li key={key}>
          <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        </li>
      ))}
    </ul>
  );
}
