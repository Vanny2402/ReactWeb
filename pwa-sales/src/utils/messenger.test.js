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

test("iOS Messenger links restore the native route used by deployed commit", () => {
  withNavigator(
    {
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      platform: "iPhone",
      maxTouchPoints: 1,
    },
    () => {
      assert.equal(
        getMessengerAppUrl({ address: "https://www.facebook.com/jane.doe" }),
        "fb-messenger://user-thread/jane.doe"
      );
      assert.equal(
        getMessengerAppUrl({
          address: "fb-messenger://user-thread/jane.doe",
        }),
        "fb-messenger://user-thread/jane.doe"
      );
      assert.equal(
        getMessengerAppUrl({
          address: "https://www.facebook.com/profile.php?id=123456789",
        }),
        "fb-messenger://user-thread/123456789"
      );
      assert.equal(
        getMessengerAppUrl({
          address:
            "https://web.facebook.com/profile.php?id=100023546955113",
        }),
        "fb-messenger://user-thread/100023546955113"
      );
      assert.equal(
        getMessengerAppUrl({
          address: "https://web.facebook.com/profile.php?id=bond.sa.1/",
        }),
        "fb-messenger://user-thread/bond.sa.1"
      );
    }
  );
});

test("Android Messenger links use the native Messenger route", () => {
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
      assert.equal(
        getMessengerAppUrl({
          address: "fb-messenger://user-thread/123456789",
        }),
        "fb-messenger://user-thread/123456789"
      );
    }
  );
});
