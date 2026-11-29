import Handlebars from 'handlebars';
import * as crypto from 'crypto';

// 从环境变量加载配置
export const loadFromEnv = (
    name: string,
    defaultValue: string = '',
    isCNBEnv?: boolean
): string => {
    const prefix = isCNBEnv ? 'CNB' : 'PLUGIN';
    const envName = `${prefix}_${name.toUpperCase()}`;
    return process.env[envName] !== undefined ? process.env[envName] || '' : defaultValue;
};

export function parseHeaders(headersStr: string): Record<string, string> {
    const headers: Record<string, string> = {};
    if (!headersStr) return headers;

    const pairs = headersStr.split(',');
    for (const pair of pairs) {
        const [key, ...valueList] = pair.split('=');
        if (key && !!valueList?.length) {
            headers[key.trim()] = valueList?.join('=').trim();
        }
    }

    return headers;
}

function escapeJsonString(str: string): string {
  // 使用 JSON.stringify 转义字符串，然后去掉外层引号
  return JSON.stringify(str).slice(1, -1);
}

export function replaceJsonTemplates(jsonStr: string, variables: Record<string, any>) {
  const jsonObj = JSON.parse(jsonStr);

  function processValue(value: any): any {
    if (typeof value === 'string') {
      const template = Handlebars.compile(value);
      let replacedValue = template(variables);
      return escapeJsonString(replacedValue); // 确保替换后的字符串是合法的 JSON
    } else if (Array.isArray(value)) {
      return value.map(processValue);
    } else if (typeof value === 'object' && value !== null) {
      const result: Record<string, any> = {};
      for (const key in value) {
        if (Object.prototype.hasOwnProperty.call(value, key)) {
          result[key] = processValue(value[key]);
        }
      }
      return result;
    }
    return value;
  }

  const processedObj = processValue(jsonObj);
  return processedObj;
}

export function generateSignature(signatureSecret: string, payload: string | Object): string {
    // 添加签名
    if (signatureSecret) {
        const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
        const hmac = crypto.createHmac('sha256', signatureSecret);
        hmac.update(data);
        const signature = hmac.digest('hex');
        return `sha256=${signature}`
    }
    return '';
}