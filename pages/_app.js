import '../styles/main.css';
import NextApp from 'next/app';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AccountNav from '../lib/account-nav';
import SiteFooter from '../lib/site-footer';
import { SiteContext } from '../lib/seo-head';
import { hostnameFrom, isLiveHost, isPrivatePath } from '../lib/seo.mjs';

function hostFromRequest(req) {
  if (!req) return '';
  return hostnameFrom(req.headers['x-forwarded-host'] || req.headers.host);
}

export default function App({ Component, pageProps, liveSite = false }) {
  const router = useRouter();
  const blockIndex = !liveSite || isPrivatePath(router.pathname);
  return <SiteContext.Provider value={{ liveSite }}>
    <Head>
      <title>{liveSite ? 'Food Truck Builder Directory' : 'Food Truck Builder Directory · Private pilot'}</title>
      {blockIndex ? <meta name="robots" content="noindex,nofollow" /> : null}
    </Head>
    <header>
      <a href="/"><img className="brandmark" src="/banner.png" srcSet="/banner.png 1x, /banner@2x.png 2x" width="1155" height="206" alt="Food Truck Builder Directory"/></a>
      <div className="header-tools">
        <nav className="site-nav" aria-label="Site">
          <a href="/about">About</a>
          <a href="/resources">Resources</a>
          <a href="/contact">Contact</a>
        </nav>
        <AccountNav />
        {liveSite ? null : <small>Private pilot</small>}
      </div>
    </header>
    <main><Component {...pageProps}/></main>
    <SiteFooter />
  </SiteContext.Provider>;
}

App.getInitialProps = async (appContext) => {
  const appProps = await NextApp.getInitialProps(appContext);
  const req = appContext.ctx.req;
  // Pages that use getStaticProps have no req at build time, so liveSite stays
  // false and production HTML is baked with noindex. Keep public pages on SSR.
  const host = req ? hostFromRequest(req) : (typeof window !== 'undefined' ? window.location.hostname : '');
  return { ...appProps, liveSite: isLiveHost(host) };
};
