import test from "node:test";
import assert from "node:assert/strict";
import { showIncomingCallNotification } from "./call-notifications.js";

test("incoming call notifications restore the call when tapped", () => {
  let opened = false;
  let closed = false;
  class FakeNotification {
    static permission = "granted";
    constructor(title, options) {
      this.title = title;
      this.options = options;
    }
    close() { closed = true; }
  }

  const notification = showIncomingCallNotification({
    name: "Alex",
    NotificationImpl: FakeNotification,
    onOpen: () => { opened = true; },
  });
  assert.equal(notification.title, "Oldtime");
  assert.equal(notification.options.body, "Alex is calling");
  assert.equal(notification.options.tag, "oldtime-incoming-call");
  notification.onclick({ preventDefault() {} });
  assert.equal(opened, true);
  assert.equal(closed, true);
});

test("unsupported or throwing mobile notification APIs do not block call controls", () => {
  class DeniedNotification {
    static permission = "denied";
    constructor() { throw new Error("must not be constructed"); }
  }
  class ThrowingNotification {
    static permission = "granted";
    constructor() { throw new Error("notifications are unavailable in this browser"); }
  }

  assert.equal(showIncomingCallNotification({ NotificationImpl: undefined }), null);
  assert.equal(showIncomingCallNotification({ NotificationImpl: DeniedNotification }), null);
  assert.equal(showIncomingCallNotification({ NotificationImpl: ThrowingNotification }), null);
});
