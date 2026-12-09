const publicFiles = new Set([
  "/thiep-cuoi",
  "/thiep-cuoi.html",
  "/thiep-cuoi/",
  "/robots.txt",
  "/assets/images/favicon.svg",
  "/assets/images/favicon-180.png",
  "/assets/images/og/wedding-invitation-v1.jpg",
  "/assets/css/invitations.css",
  "/assets/css/invitation-atelier.css",
  "/assets/js/invitations.js",
  "/assets/js/invitation-catalogue.js",
  "/assets/js/invitation-art.js",
]);

const invitationAssets = /^\/assets\/(?:images\/invitations\/[a-z0-9-]+\.(?:webp|jpg)|fonts\/(?:playfair-display|be-vietnam-pro|great-vibes)-[0-9]+\.ttf)$/;

function authorized(request, password) {
  const authorization = request.headers.get("Authorization") ?? "";
  const credentials = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(authorization);
  if (!password || !credentials) return false;

  const expected = btoa(`wedding:${password}`);
  const encoder = new TextEncoder();
  if (credentials[1].length !== expected.length) return false;
  return crypto.subtle.timingSafeEqual(encoder.encode(credentials[1]), encoder.encode(expected));
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (publicFiles.has(pathname) || invitationAssets.test(pathname)) {
      return env.ASSETS.fetch(request);
    }

    if (!authorized(request, env.WEDDING_PASSWORD)) {
      return new Response("Nhập tài khoản wedding và mật khẩu để mở trang này.", {
        status: 401,
        headers: {
          "WWW-Authenticate": 'Basic realm="Wedding", charset="UTF-8"',
          "Cache-Control": "private, no-store",
          "Content-Type": "text/plain; charset=utf-8",
        },
      });
    }

    const response = await env.ASSETS.fetch(request);
    const privateResponse = new Response(response.body, response);
    privateResponse.headers.set("Cache-Control", "private, no-store");
    return privateResponse;
  },
};
