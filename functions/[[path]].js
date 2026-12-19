import authDeviceCheck from "../api/auth/device-check.js";
import authLogin from "../api/auth/login.js";
import authLogout from "../api/auth/logout.js";
import authRegister from "../api/auth/register.js";
import authSetPin from "../api/auth/set-pin.js";
import chatConversations from "../api/chat/conversations.js";
import chatCreate from "../api/chat/create.js";
import chatMessages from "../api/chat/messages.js";
import chatSearch from "../api/chat/search.js";
import moderationReport from "../api/moderation/report.js";
import socialBlocks from "../api/social/blocks.js";
import socialFriends from "../api/social/friends.js";
import socialProfile from "../api/social/profile.js";
import supportMessages from "../api/support/messages.js";

const routes = {
  "/api/auth/device-check": authDeviceCheck,
  "/api/auth/login": authLogin,
  "/api/auth/logout": authLogout,
  "/api/auth/register": authRegister,
  "/api/auth/set-pin": authSetPin,
  "/api/chat/conversations": chatConversations,
  "/api/chat/create": chatCreate,
  "/api/chat/messages": chatMessages,
  "/api/chat/search": chatSearch,
  "/api/moderation/report": moderationReport,
  "/api/social/blocks": socialBlocks,
  "/api/social/friends": socialFriends,
  "/api/social/profile": socialProfile,
  "/api/support/messages": supportMessages
};

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  // Let Cloudflare Pages serve normal site files and routes.
  if (!url.pathname.startsWith("/api/")) return context.next();

  const handler = routes[url.pathname.replace(/\/$/, "")];
  if (!handler) {
    return Response.json({ error: "API route not found." }, { status: 404 });
  }

  let body = {};
  if (!["GET", "HEAD"].includes(request.method.toUpperCase())) {
    const raw = await request.text();
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        return Response.json({ error: "Invalid JSON request body." }, { status: 400 });
      }
    }
  }

  const headers = Object.fromEntries(request.headers.entries());
  const req = {
    method: request.method.toUpperCase(),
    headers,
    query: Object.fromEntries(url.searchParams.entries()),
    body
  };

  let statusCode = 200;
  const responseHeaders = new Headers();
  let responseBody = "";

  const res = {
    status(code) {
      statusCode = Number(code) || 200;
      return this;
    },
    setHeader(name, value) {
      responseHeaders.set(name, value);
      return this;
    },
    end(value = "") {
      responseBody = value == null ? "" : String(value);
      return undefined;
    }
  };

  try {
    await handler(req, res);
    if (!responseHeaders.has("Content-Type")) {
      responseHeaders.set("Content-Type", "application/json; charset=utf-8");
    }
    if (!responseHeaders.has("Cache-Control")) {
      responseHeaders.set("Cache-Control", "no-store");
    }
    return new Response(responseBody, { status: statusCode, headers: responseHeaders });
  } catch (error) {
    console.error("Cloudflare API adapter:", url.pathname, error);
    return Response.json(
      { error: "حدث خطأ داخلي في الخادم. راجع سجلات Cloudflare لمعرفة التفاصيل." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
