/**
 * 测试脚本 - 用于测试 cnb-webhook-node 插件
 * 
 * 使用方法：
 * ts-node test.ts
 */

import { Plugin } from './src/plugin';
import { colors } from './src/defaults';
import { logger } from './src/log';

process.env = {
  ...process.env,
  PLUGIN_MESSAGE: `SDFASDF
DSADF
FSDASDAF`,
  PLUGIN_TEST: `"SFADFSDFSAD"`,
  PLUGIN_URLS: 'https://httpbin.org/post',
  PLUGIN_METHOD: 'POST',
  PLUGIN_CONTENT_TYPE: 'application/json',
  PLUGIN_USERNAME: 'admin',
  PLUGIN_PASSWORD: '123455',
  PLUGIN_TOKEN_TYPE: 'token',
  PLUGIN_TOKEN_VALUE: '1243234',
  PLUGIN_VALID_RESPONSE_CODES: '200,201,202',
  PLUGIN_SIGNATURE_HEADER: 'X-CNB-Signature',
  PLUGIN_SIGNATURE_SECRET: '1234567890',
  PLUGIN_SKIP_VERIFY: 'true',
  PLUGIN_DEBUG: 'true',
  // PLUGIN_TEMPLATE: JSON.stringify({"message":"Hello from cnb-webhook-node!","repoName":"{{PLUGIN_MESSAGE}}","test":"{{PLUGIN_TEST}}"}),
}

// 测试函数
async function runTest(): Promise<void> {
  logger.info(`${colors.cyan}Starting test for cnb-webhook-node...${colors.reset}`);
  logger.info(`${colors.cyan}Using settings:${colors.reset}`);
  
  try {
    const plugin = new Plugin();
    const success = await plugin.execute();
    
    if (success) {
      logger.info(`${colors.green}Test completed successfully!${colors.reset}`);
      process.exit(0);
    } else {
      logger.error(`${colors.red}Test failed!${colors.reset}`);
      process.exit(1);
    }
  } catch (err) {
    logger.error(`${colors.red}Test error: ${(err as Error).message}${colors.reset}`);
    process.exit(1);
  }
}

// 运行测试
runTest();