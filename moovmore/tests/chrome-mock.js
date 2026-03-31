global.chrome = {
  storage: {
    local: {
      get: jest.fn((_keys, callback) => callback({})),
      set: jest.fn()
    }
  },
  runtime: {
    sendMessage: jest.fn(),
    onMessage: { addListener: jest.fn() },
    getURL: jest.fn((path) => `chrome-extension://mock-id/${path}`)
  },
  alarms: {
    create: jest.fn(),
    clear: jest.fn((_name, callback) => callback && callback()),
    get: jest.fn((_name, callback) => callback(null)),
    onAlarm: { addListener: jest.fn() }
  },
  tabs: {
    query: jest.fn((_query, callback) => callback([])),
    sendMessage: jest.fn()
  }
};
