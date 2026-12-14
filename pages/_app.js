import '../styles/main.css';
import Head from 'next/head';
import AccountNav from '../lib/account-nav';
export default function App({Component,pageProps}){return <><Head><title>Food Truck Builder Directory · Private pilot</title><meta name="robots" content="noindex,nofollow"/></Head><header><a href="/"><picture><source media="(max-width: 640px)" srcSet="/brand/shield.jpg"/><img className="brandmark" src="/brand/wordmark.png" alt="Food Truck Builder Directory"/></picture></a><div className="header-tools"><AccountNav /><small>Private pilot</small></div></header><main><Component {...pageProps}/></main></>}
