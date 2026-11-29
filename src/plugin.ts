/**
 * CNB Webhook Plugin - 核心逻辑
 */

import axios, { AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import * as https from 'https';
import { colors } from './defaults';
import { loadFromEnv, parseHeaders, replaceJsonTemplates, generateSignature } from './utils';
import { logger } from './log';

/**
 * 插件设置接口
 */
export interface PluginSettings {
  urls?: string[];
  method?: string;
  contentType?: string;
  headers?: Record<string, string>;

  username?: string;
  password?: string;
  tokenValue?: string;
  tokenType?: string;
  validResponseCodes?: number[];

  signatureHeader?: string;
  signatureSecret?: string;
  skipVerify?: boolean;

  template?: string;
  debug?: boolean;
}

/**
 * Plugin 类 - 处理webhook请求的核心逻辑
 */
export class Plugin {
  private settings: PluginSettings;

  /**
   * 构造函数
   * @param settings - 插件配置
   */
  constructor() {
    this.settings = {
      urls: loadFromEnv('urls').split(',').filter(Boolean),
      method: loadFromEnv('method', 'POST'),
      contentType: loadFromEnv('content_type', 'application/json'),
      headers: parseHeaders(loadFromEnv('headers')),

      username: loadFromEnv('username'),
      password: loadFromEnv('password'),
      tokenValue: loadFromEnv('token_value'),
      tokenType: loadFromEnv('token_type', 'Bearer'),
      validResponseCodes: loadFromEnv('valid_response_codes').split(',').filter(Boolean).map(val => Number(val)),

      signatureHeader: loadFromEnv('signature_header', 'X-CNB-Signature'),
      signatureSecret: loadFromEnv('signature_secret'),
      skipVerify: loadFromEnv('skip_verify') === 'true',

      template: loadFromEnv('template'),
      debug: loadFromEnv('debug') === 'true',
    };
  }

  /**
   * 执行插件逻辑
   * @returns 成功返回true，失败返回false
   */
  public async execute(): Promise<boolean> {
    const {
      urls,
      method,
      contentType,
      headers,

      validResponseCodes,

    } = this.settings;

    if (!urls || urls.length === 0) {
      logger.error(`${colors.red}Error: No URLs provided${colors.reset}`);
      return false;
    }

    // 处理模板
    const payload = this.transformTemplate();

    // 配置请求选项
    const requestOptions: AxiosRequestConfig = {
      method: method || 'POST',
      headers: {
        'Content-Type': contentType || 'application/json',
        ...headers,
        ...this.getSignatureHeader(payload),
        ...this.getAuthorizationHeader(),
      },
      data: payload,
      // 跳过SSL验证
      httpsAgent: this.getHttpsAgent(),
      ...this.getAuth(),
    };

    // 发送请求到所有URL
    let success = true;
    for (const url of urls) {
      logger.debug(`${colors.cyan}Debug: Sending ${requestOptions.method} request to ${url}${colors.reset}`);
      logger.debug(`${colors.cyan}Debug: Headers: ${JSON.stringify(requestOptions.headers)}${colors.reset}`);
      logger.debug(`${colors.cyan}Debug: Payload: ${JSON.stringify(requestOptions.data, null, 2)}${colors.reset}`);

      try {
        const response: AxiosResponse = await axios({
          ...requestOptions,
          url
        });
        logger.debug(`${colors.green}Debug: Received response status: ${response.status}${colors.reset}`);
        logger.debug(`${colors.green}Debug: Response body: ${JSON.stringify(response.data, null, 2)}${colors.reset}`);

        // 验证响应状态码
        logger.info(validResponseCodes, typeof response.status)
        if (!!validResponseCodes?.length && !validResponseCodes.includes(response.status)) {
          logger.error(`${colors.red}Error: Invalid response status code: ${response.status}, expected: ${validResponseCodes.join(', ')}${colors.reset}`);
          success = false;
        }
      } catch (err) {
        const error = err as AxiosError;
        logger.error(`${colors.red}Error: Request to ${url} failed: ${error.message}${colors.reset}`);

        if (error.response) {
          logger.debug(`${colors.red}Debug: Response status: ${error.response.status}${colors.reset}`);
          logger.debug(`${colors.red}Debug: Response body: ${JSON.stringify(error.response.data, null, 2)}${colors.reset}`);
        }

        success = false;
      }
    }

    return success;
  }

  private transformTemplate() {
    const { template } = this.settings;
    if (!template) {
      // 后续改为返回默认的一些环境变量值
      return this.getDefaultTemplate();
    }

    const payload = replaceJsonTemplates(template, process.env); // 使用环境变量替换模板中的变量

    return payload;
  }

  private getSignatureHeader(payload: string | Object): Record<string, string> {
    if (typeof payload != 'string') {
      payload = JSON.stringify(payload);
    }
    const { signatureSecret, signatureHeader } = this.settings;
    if (!signatureSecret || !signatureHeader) {
      return {};
    }

    const signature = generateSignature(signatureSecret, payload);
    logger.debug(`${colors.cyan}Debug: Generated signature: ${signature}${colors.reset}`);

    if (!signature) {
      return {};
    }

    return {
      [signatureHeader]: signature,
    };
  }

  private getAuthorizationHeader() {
    const {
      tokenType,
      tokenValue,
    } = this.settings;
    if (!tokenType || !tokenValue) {
      return {};
    }

    return {
      Authorization: `${tokenType} ${tokenValue}`,
    }
  }

  private getHttpsAgent() {
    return this.settings.skipVerify
      ? new https.Agent({ rejectUnauthorized: false })
      : undefined;
  }

  private getAuth() {
    const {
      username,
      password,
    } = this.settings;
    if (!username || !password) {
      return {};
    }
    return {
      auth: {
        username,
        password,
      }
    }
  }

  private getDefaultTemplate() {
    const cnbVariables = [
      "CNB_WEB_PROTOCOL",
      "CNB_WEB_HOST",
      "CNB_WEB_ENDPOINT",
      "CNB_API_ENDPOINT",
      "CNB_GROUP_SLUG",
      "CNB_GROUP_SLUG_LOWERCASE",
      "CNB_EVENT",
      "CNB_EVENT_URL",
      "CNB_BRANCH",
      "CNB_BRANCH_SHA",
      "CNB_TOKEN_USER_NAME",
      "CNB_IS_CRONEVENT",
      "CNB_DOCKER_REGISTRY",
      "CNB_HELM_REGISTRY",
      "CNB_BEFORE_SHA",
      "CNB_COMMIT",
      "CNB_COMMIT_SHORT",
      "CNB_COMMIT_MESSAGE",
      "CNB_COMMIT_MESSAGE_TITLE",
      "CNB_COMMITTER",
      "CNB_COMMITTER_EMAIL",
      "CNB_IS_TAG",
      "CNB_TAG_MESSAGE",
      "CNB_TAG_RELEASE_TITLE",
      "CNB_TAG_RELEASE_DESC",
      "CNB_TAG_IS_RELEASE",
      "CNB_TAG_IS_PRE_RELEASE",
      "CNB_IS_NEW_BRANCH",
      "CNB_IS_NEW_BRANCH_WITH_UPDATE",
      "CNB_REPO_SLUG",
      "CNB_REPO_SLUG_LOWERCASE",
      "CNB_REPO_NAME",
      "CNB_REPO_NAME_LOWERCASE",
      "CNB_REPO_ID",
      "CNB_REPO_URL_HTTPS",
      "CNB_BUILD_ID",
      "CNB_BUILD_WEB_URL",
      "CNB_BUILD_START_TIME",
      "CNB_BUILD_USER",
      "CNB_BUILD_USER_ID",
      "CNB_BUILD_STAGE_NAME",
      "CNB_BUILD_JOB_NAME",
      "CNB_BUILD_JOB_KEY",
      "CNB_BUILD_WORKSPACE",
      "CNB_BUILD_FAILED_MSG",
      "CNB_BUILD_FAILED_STAGE_NAME",
      "CNB_PIPELINE_NAME",
      "CNB_PIPELINE_KEY",
      "CNB_PIPELINE_ID",
      "CNB_PIPELINE_DOCKER_IMAGE",
      "CNB_CPUS",
      "CNB_IS_RETRY",
      "CNB_PULL_REQUEST",
      "CNB_PULL_REQUEST_LIKE",
      "CNB_PULL_REQUEST_PROPOSER",
      "CNB_PULL_REQUEST_TITLE",
      "CNB_PULL_REQUEST_BRANCH",
      "CNB_PULL_REQUEST_SHA",
      "CNB_PULL_REQUEST_TARGET_SHA",
      "CNB_PULL_REQUEST_MERGE_SHA",
      "CNB_PULL_REQUEST_SLUG",
      "CNB_PULL_REQUEST_ACTION",
      "CNB_PULL_REQUEST_ID",
      "CNB_PULL_REQUEST_IID",
      "CNB_PULL_REQUEST_REVIEWERS",
      "CNB_PULL_REQUEST_REVIEW_STATE",
      "CNB_REVIEW_REVIEWED_BY",
      "CNB_REVIEW_LAST_REVIEWED_BY",
      "CNB_VSCODE_WEB_URL",
      "CNB_ISSUE_ID",
      "CNB_ISSUE_IID",
      "CNB_ISSUE_TITLE",
      "CNB_ISSUE_DESCRIPTION",
      "CNB_ISSUE_OWNER",
      "CNB_ISSUE_STATE",
      "CNB_ISSUE_IS_RESOLVED",
      "CNB_COMMENT_ID",
      "CNB_COMMENT_BODY"
    ];
    const data: Record<string, string> = {};
    cnbVariables.forEach(val => {
      if (val && process.env[val] !== undefined) {
        data[val] = process.env[val];
      }
    })
    return data;
  }
}

export default Plugin;