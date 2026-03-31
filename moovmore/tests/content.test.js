const { showBanner, removeBanner, handleMessage } = require("../content");

beforeEach(() => {
  jest.clearAllMocks();
  document.body.innerHTML = "";
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("showBanner", () => {
  test("injects a host element into the page", () => {
    showBanner(null);
    expect(document.getElementById("moovmore-host")).not.toBeNull();
  });

  test("replaces any existing banner instead of stacking", () => {
    showBanner(null);
    showBanner(null);
    expect(document.querySelectorAll("#moovmore-host").length).toBe(1);
  });

  test("auto-removes after 8 seconds", () => {
    showBanner(null);
    expect(document.getElementById("moovmore-host")).not.toBeNull();
    jest.advanceTimersByTime(8000);
    expect(document.getElementById("moovmore-host")).toBeNull();
  });
});

describe("removeBanner", () => {
  test("removes the banner from the page", () => {
    showBanner(null);
    removeBanner();
    expect(document.getElementById("moovmore-host")).toBeNull();
  });

  test("does nothing if no banner is present", () => {
    expect(() => removeBanner()).not.toThrow();
  });
});

describe("handleMessage", () => {
  test("showBanner action injects the banner", () => {
    handleMessage({ action: "showBanner", nextTime: "2:30 PM" });
    expect(document.getElementById("moovmore-host")).not.toBeNull();
  });

  test("other actions are ignored", () => {
    handleMessage({ action: "start" });
    expect(document.getElementById("moovmore-host")).toBeNull();
  });
});
