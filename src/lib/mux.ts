import Mux from "@mux/mux-node";

// Server-only — Mux Admin API + JWT signing. Never expose tokens client-side.
// Player consumes a short-lived signed JWT; without it the playback URL refuses
// to serve. Source: docs.mux.com/guides/video/secure-video-playback.

const tokenId = process.env.MUX_TOKEN_ID ?? "";
const tokenSecret = process.env.MUX_TOKEN_SECRET ?? "";
const signingKeyId = process.env.MUX_SIGNING_KEY_ID ?? "";
const signingKeyPrivate = process.env.MUX_SIGNING_KEY_PRIVATE ?? "";

export const muxConfigured = !!(tokenId && tokenSecret);
export const muxSigningConfigured = !!(signingKeyId && signingKeyPrivate);

const mux = muxConfigured ? new Mux({ tokenId, tokenSecret }) : null;

// Sign a playback JWT with a short TTL. Re-issued every time the lesson page
// loads — even if the user copies the URL, after expiry it stops working.
export async function signPlaybackToken(
  playbackId: string,
  expirationSeconds = 3600,
): Promise<string | null> {
  if (!mux || !muxSigningConfigured) return null;
  // The SDK's JWT helper accepts a base64-encoded private key in env.
  const token = await mux.jwt.signPlaybackId(playbackId, {
    expiration: `${expirationSeconds}s`,
    keyId: signingKeyId,
    keySecret: signingKeyPrivate,
  });
  return token;
}
