import crypto from 'crypto';

export async function GET(request) {
  try {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;

    const token = crypto.randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 2400;
    const signature = crypto
      .createHmac('sha1', privateKey)
      .update(token + expire)
      .digest('hex');

    return Response.json({ token, expire, signature, publicKey });
  } catch (err) {
    console.error('Auth error:', err.message);
    return Response.json({ error: err.message }, { status: 500 });
  }
}