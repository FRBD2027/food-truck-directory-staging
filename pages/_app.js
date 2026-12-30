import '../styles/main.css';
import NextApp from 'next/app';
import Head from 'next/head';
import { useRouter } from 'next/router';
import AccountNav from '../lib/account-nav';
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
      <a href="/"><picture><source media="(max-width: 640px)" srcSet="/brand/shield.jpg"/><img className="brandmark" src="/brand/wordmark.png" alt="Food Truck Builder Directory"/></picture></a>
      <div className="header-tools"><AccountNav />{liveSite ? null : <small>Private pilot</small>}</div>
    </header>
    <main><Component {...pageProps}/></main>
  </SiteContext.Provider>;
}

App.getInitialProps = async (appContext) => {
  const appProps = await NextApp.getInitialProps(appContext);
  const req = appContext.ctx.req;
  const host = req ? hostFromRequest(req) : (typeof window !== 'undefined' ? window.location.hostname : '');
  return { ...appProps, liveSite: isLiveHost(host) };
};
