import assert from "node:assert/strict";
import { test } from "node:test";
import { getMessengerAppUrl } from "./messenger.js";

function withNavigator(value, callback) {
  const originalDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "navigator"
  );

  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value,
  });

  try {
    callback();
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, "navigator", originalDescriptor);
    } else {
      delete globalThis.navigator;
    }
  }
}

test("iOS username links route through Messenger's universal link", () => {
  withNavigator(
    {
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      platform: "iPhone",
      maxTouchPoints: 1,
    },
    () => {
      assert.equal(
        getMessengerAppUrl({ address: "https://www.facebook.com/jane.doe" }),
        "https://m.me/jane.doe"
      );
      assert.equal(
        getMessengerAppUrl({
          address: "fb-messenger://user-thread/jane.doe",
        }),
        "https://m.me/jane.doe"
      );
      assert.equal(
        getMessengerAppUrl({
          address: "https://www.facebook.com/profile.php?id=123456789",
        }),
        "fb-messenger://user-thread/123456789"
      );
    }
  );
});

test("Android usernames keep using the Messenger app URI scheme", () => {
  withNavigator(
    {
      userAgent: "Mozilla/5.0 (Linux; Android 15)",
      platform: "Linux armv8l",
      maxTouchPoints: 5,
    },
    () => {
      assert.equal(
        getMessengerAppUrl({ address: "https://www.facebook.com/jane.doe" }),
        "fb-messenger://user-thread/jane.doe"
      );
    }
  );
});
