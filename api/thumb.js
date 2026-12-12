// GET /api/thumb?u=<instagram image url>  ->  the image itself
//
// Instagram image links expire after a few days, so the page reads the
// picture through this function each time. Only Instagram picture
// addresses are accepted.

module.exports = async (req, res) => {
  const target = req.query.u;

  let allowed = false;
  if (typeof target === 'string') {
    try {
      const url = new URL(target);
      allowed = url.protocol === 'https:' && /(^|\.)cdninstagram\.com$/.test(url.hostname);
    } catch (error) {
      allowed = false;
    }
  }

  if (!allowed) {
    return res.status(400).send('Not allowed');
  }

  try {
    const image = await fetch(target);
    if (!image.ok) {
      return res.status(image.status).send('Image unavailable');
    }
    const buffer = Buffer.from(await image.arrayBuffer());
    res.setHeader('Content-Type', image.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(buffer);
  } catch (error) {
    return res.status(500).send('Image unavailable');
  }
};
