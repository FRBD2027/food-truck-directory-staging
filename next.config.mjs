export default {
  async redirects() {
    return [{ source: '/admin/queue', destination: '/review', permanent: false }];
  },
};
