import zlib from 'node:zlib';

/**
 * Minimal gzip response compression with no extra dependency.
 *
 * JSON from this API (the pose library alone is tens of kilobytes) compresses by
 * ~85%, which is the single biggest win on a slow mobile connection. Only text-like
 * responses above `threshold` bytes are compressed, and only when the client sent
 * `Accept-Encoding: gzip`. Already-encoded and `Cache-Control: no-transform`
 * responses are left alone.
 */
const COMPRESSIBLE = /json|text|javascript|xml|svg/i;

export function compress({ threshold = 1024, level = 6 } = {}) {
  return function compressMiddleware(req, res, next) {
    const accepts = /\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''));
    const send = res.send.bind(res);

    res.send = function patchedSend(body) {
      // Objects go through res.json() -> res.send(string); let that second call do the work.
      const isText = typeof body === 'string';
      if (!accepts || req.method === 'HEAD' || res.headersSent || res.getHeader('Content-Encoding') || (!isText && !Buffer.isBuffer(body))) {
        return send(body);
      }
      const type = String(res.getHeader('Content-Type') || '');
      const noTransform = /no-transform/i.test(String(res.getHeader('Cache-Control') || ''));
      const buf = isText ? Buffer.from(body, 'utf8') : body;
      if (!COMPRESSIBLE.test(type) || noTransform || buf.length < threshold) return send(body);

      res.vary('Accept-Encoding');
      zlib.gzip(buf, { level }, (err, zipped) => {
        if (err) return send(body);
        res.setHeader('Content-Encoding', 'gzip');
        return send(zipped);
      });
      return res;
    };
    next();
  };
}

export default compress;
