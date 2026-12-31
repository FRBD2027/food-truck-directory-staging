export default function SiteFooter() {
  return <footer className="site-footer">
    <nav aria-label="Site">
      <a href="/about">About</a>
      <a href="/resources">Resources</a>
      <a href="/contact">Contact</a>
      <a href="/privacy">Privacy Policy</a>
      <a href="/terms">Terms of Use</a>
    </nav>
    <nav aria-label="Builders">
      <a href="/login">Builder sign in</a>
      <a href="/account">Your account</a>
    </nav>
  </footer>;
}
