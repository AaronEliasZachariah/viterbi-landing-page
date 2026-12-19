// Static assets are served first. Keep the public Google ownership file off the
// second custom domain and preserve its exact .html URL on the verified host.
const file = 'googlec016399bb48bd707.html';

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.origin === 'https://viterbi.aeliasz.com' && url.pathname === '/' + file &&
        (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(request.method === 'HEAD' ? null : 'google-site-verification: ' + file, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex',
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
