// Cloudflare Pages: each preview app answers for its own addresses, such as /shop/product/5. Files never come through here (see _routes.json).
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const app = url.pathname.split('/')[1];
    if (app === 'shop' || app === 'owner') { url.pathname = `/${app}/`; url.search = ''; }
    return env.ASSETS.fetch(new Request(url, { method: request.method, headers: request.headers }));
  },
};
