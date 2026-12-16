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

export function getMessengerAppUrl(customer) {
  const identity = String(customer?.address || "").trim();
  if (!identity) return null;

  if (identity.toLowerCase().startsWith("fb-messenger://user-thread/")) {
    return identity;
  }

  if (
    !/^[a-z][a-z\d+.-]*:\/\//i.test(identity) &&
    !identity.includes("/") &&
    /^[\w.-]+$/.test(identity)
  ) {
    return `fb-messenger://user-thread/${encodeURIComponent(identity)}`;
  }

  let url;
  try {
    url = new URL(
      /^[a-z][a-z\d+.-]*:\/\//i.test(identity)
        ? identity
        : `https://${identity}`
    );
  } catch {
    return /^[\w.-]+$/.test(identity)
      ? `fb-messenger://user-thread/${encodeURIComponent(identity)}`
      : null;
  }

  const host = url.hostname.toLowerCase();
  const isFacebook =
    host === "fb.com" ||
    host.endsWith(".fb.com") ||
    host === "facebook.com" ||
    host.endsWith(".facebook.com");
  const isMessenger = host === "messenger.com" || host.endsWith(".messenger.com");
  let profileId = url.searchParams.get("id");

  if (!profileId && (host === "m.me" || host.endsWith(".m.me"))) {
    profileId = url.pathname.split("/").filter(Boolean)[0];
  }

  if (!profileId && (isFacebook || isMessenger)) {
    const segments = url.pathname.split("/").filter(Boolean);
    if (segments[0] === "messages" && segments[1] === "t") {
      profileId = segments[2];
    } else if (isMessenger && segments[0] === "t") {
      profileId = segments[1];
    } else if (segments[0] === "people") {
      profileId = segments[segments.length - 1];
    } else if (
      segments[0] &&
      !["login", "messages", "profile.php", "share", "watch"].includes(
        segments[0].toLowerCase()
      )
    ) {
      profileId = segments[0];
    }
  }

  if (!profileId) return null;
  return `fb-messenger://user-thread/${encodeURIComponent(profileId)}`;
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
