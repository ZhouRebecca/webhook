import * as log4js from 'log4js';

log4js.configure({
  appenders: {
    console: {
      type: 'console',
      layout: {
        type: 'pattern',
        pattern: '[%p][%d{yy-MM-dd hh:mm:ss}][%c][%f{2} %l] %m',
      },
    },
  },
  categories: {
    default: {
      appenders: ['console'],
      level: process.env.PLUGIN_DEBUG === 'true' ? 'debug' : 'info',
      enableCallStack: true,
    },
  },
});

export const logger = log4js.getLogger();