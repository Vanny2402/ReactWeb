function messengerSearchUrl(name) {
  return `https://www.facebook.com/messages/search?q=${encodeURIComponent(name || "")}`;
}

export function isMobileDevice() {
  if (typeof navigator === "undefined") return false;

  return (
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function getMessengerUrl(customer) {
  const identity = String(customer?.address || "").trim();
  if (!identity) return messengerSearchUrl(customer?.name);

  try {
    const url = new URL(identity);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return messengerSearchUrl(identity);
    }

    const host = url.hostname.toLowerCase();
    const isFacebook =
      host === "fb.com" ||
      host.endsWith(".fb.com") ||
      host === "facebook.com" ||
      host.endsWith(".facebook.com");
    if (host === "m.me" || host.endsWith(".m.me")) {
      return `https://m.me${url.pathname}${url.search}`;
    }
    if (isFacebook) {
      const profileId = url.searchParams.get("id");
      if (profileId) return `https://m.me/${encodeURIComponent(profileId)}`;
      const username = url.pathname.split("/").filter(Boolean)[0];
      if (username && username !== "messages") {
        return `https://m.me/${encodeURIComponent(username)}`;
      }
      return url.href;
    }
    return url.href;
  } catch {
    return messengerSearchUrl(identity);
  }
}
