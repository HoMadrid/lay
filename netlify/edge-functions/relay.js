const hadaf = (Netlify.env.get("url") || "").replace(/\/$/, "");

const STRIP_HEADERS = new Set([
  "vps",
  "ertebat",
  "keep-alive",
  "gholam-authenticate",
  "gholam-authorization",
  "te",
  "trailer",
  "jabejayi-encoding",
  "upgrade",
  "montaghel",
  "x-montaghel-vps",
  "x-montaghel-proto",
  "x-montaghel-port",
]);

export default async function handler(request) {
  if (!hadaf) {
    return new Response("Misconfigured: url is not set", { status: 500 });
  }

  try {
    const url = new URL(request.url);
    const targetUrl = hadaf + url.pathname + url.search;

    const headers = new Headers();
    let clientIp = null;

    for (const [key, value] of request.headers) {
      const k = key.toLowerCase();
      if (STRIP_HEADERS.has(k)) continue;
      if (k.startsWith("x-nf-")) continue;
      if (k.startsWith("x-netlify-")) continue;
      if (k === "x-real-ip") {
        clientIp = value;
        continue;
      }
      if (k === "x-montaghel-for") {
        if (!clientIp) clientIp = value;
        continue;
      }
      headers.set(k, value);
    }

    if (clientIp) headers.set("x-montaghel-for", clientIp);

    const method = request.method;
    const hasBody = method !== "GET" && method !== "HEAD";

    const fetchOptions = {
      method,
      headers,
      redirect: "manual",
    };

    if (hasBody) {
      fetchOptions.body = request.body;
    }

    const upstream = await fetch(targetUrl, fetchOptions);

    const responseHeaders = new Headers();
    for (const [key, value] of upstream.headers) {
      if (key.toLowerCase() === "jabejayi-encoding") continue;
      responseHeaders.set(key, value);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    return new Response("Bad Gateway: gond Failed", { status: 502 });
  }
}
