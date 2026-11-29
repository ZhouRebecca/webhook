
import { Plugin } from './plugin';
import { colors } from './defaults';
import { logger } from './log';

// 主函数
async function main(): Promise<void> {
  try {
    const plugin = new Plugin();
    const success = await plugin.execute();
    
    if (!success) {
      process.exit(1);
    }
  } catch (err) {
    logger.error(`${colors.red}Error: ${(err as Error).message}${colors.reset}`);
    process.exit(1);
  }
}

// 执行主函数
main();