export default {
  async redirects() {
    return [{ source: '/admin/queue', destination: '/review', permanent: false }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [{key: 'X-Robots-Tag', value: 'noindex, nofollow'}]
    }];
  }
};
