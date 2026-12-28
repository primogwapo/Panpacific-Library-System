const app = require('../lib/app');

module.exports = (req, res) => {
  const url = new URL(req.url, 'http://x');
  const path = url.searchParams.get('__path');

  if (path !== null) {
    url.searchParams.delete('__path');
    const query = url.searchParams.toString();
    req.url = '/api/' + path + (query ? '?' + query : '');
  }

  return app(req, res);
};
