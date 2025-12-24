// miniprogram/utils/api.js
// 默认使用本地开发地址
let BASE_URL = 'https://127.0.0.1:3000'; 
// 真机调试要换成你电脑局域网 IP，比如：http://192.168.1.8:3000

// 全局变量：用于处理并发401时的登录状态
let refreshingPromise = null;

/**
 * 获取token
 * @returns {string} - token值
 */
function getToken() {
  return wx.getStorageSync('token') || '';
}

/**
 * 设置token
 * @param {string} token - 要保存的token
 */
function setToken(token) {
  wx.setStorageSync('token', token);
}

/**
 * 清除token
 */
function clearToken() {
  wx.removeStorageSync('token');
}

/**
 * 设置Base URL，用于真机调试时切换到局域网IP
 * @param {string} url - 新的Base URL
 */
function setBaseUrl(url) {
  BASE_URL = url;
  console.log(`[API] Base URL set to: ${url}`);
}

/**
 * 获取当前Base URL
 * @returns {string}
 */
function getBaseUrl() {
  return BASE_URL;
}

/**
 * 统一请求：自动带 Authorization
 * @param {Object} options - 请求选项
 * @param {string} options.path - 请求路径
 * @param {string} options.method - 请求方法
 * @param {Object} options.data - 请求数据
 * @param {boolean} options.needAuth - 是否需要授权
 * @returns {Promise} - 返回Promise
 */
async function request({ path, method = 'GET', data, needAuth = true }) {
  const makeRequest = () => {
    return new Promise((resolve, reject) => {
      const token = getToken();
      const url = BASE_URL + path;
      
      // 打印请求日志
      console.log('[REQ]', method, url, data);

      wx.request({
        url: url,
        method,
        data,
        header: {
          'Content-Type': 'application/json',
          ...(needAuth && token ? { Authorization: `Bearer ${token}` } : {})
        },
        complete: (r) => {
          const { statusCode, data: responseBody } = r;
          
          // 打印响应日志
          console.log('[RES]', statusCode, responseBody);
          
          // 根据statusCode判断成功失败
          if (statusCode >= 200 && statusCode < 300) {
            resolve(responseBody);
          } else {
            reject({ statusCode, data: responseBody });
          }
        },
        fail: (err) => {
          console.log(`[API] ${method} ${path} Request Failed:`, err);
          reject(err);
        }
      });
    });
  };

  try {
    // 发起第一次请求
    const response = await makeRequest();
    return response;
  } catch (error) {
    // 处理401错误
    if (error.statusCode === 401 && needAuth) {
      return handle401(error, makeRequest);
    }
    
    // 非401错误直接返回
    return Promise.reject(error);
  }
}

/**
 * 处理401错误：token过期自动重登
 * @param {Object} error - 错误对象
 * @param {Function} makeRequest - 重新请求的函数
 * @returns {Promise} - 返回Promise
 */
async function handle401(error, makeRequest) {
  // 并发控制：检查是否已有刷新token的请求
  if (!refreshingPromise) {
    // 清理旧token
    clearToken();
    
    // 发起新的登录请求，并将Promise保存到全局变量
    refreshingPromise = ensureLogin().finally(() => {
      // 登录完成后清除全局变量
      refreshingPromise = null;
    });
  }

  try {
    // 等待登录完成，获取新token
    await refreshingPromise;
    
    // 用新token重试一次原请求
    const retryResponse = await makeRequest();
    return retryResponse;
  } catch (retryError) {
    // 重试失败，返回错误
    return Promise.reject(retryError);
  }
}

/**
 * 确保登录：自动完成登录流程
 * @param {string} passedCode - 可选的已获取的code
 * @returns {Promise<string>} - 返回token
 */
async function ensureLogin(passedCode) {
  console.log('[ensureLogin] 开始执行');
  
  // 1. 清除本地已有token，确保每次登录都调用后端API（开发测试用）
  console.log('[ensureLogin] 清除本地已有token，确保调用后端API');
  clearToken();
  
  // 2. 检查本地token（虽然上面已经清除，但保留逻辑）
  const token = getToken();
  console.log('[ensureLogin] 检查本地token，结果:', !!token);
  if (token) {
    console.log('[ensureLogin] 本地已有token，直接返回');
    return token;
  }

  // 3. 否则调用wx.login获取code（如果传入passedCode则用passedCode，不再重复wx.login）
  console.log('[ensureLogin] 准备获取code，passedCode:', passedCode);
  const code =
    passedCode ||
    (await new Promise((resolve, reject) => {
      console.log('[ensureLogin] 调用wx.login()');
      wx.login({
        success: (res) => {
          console.log('[ensureLogin] wx.login 成功，res:', res);
          if (res.code) resolve(res.code);
          else {
            console.error('[ensureLogin] wx.login 成功但没有code:', res);
            reject(res);
          }
        },
        fail: (err) => {
          console.error('[ensureLogin] wx.login 失败:', err);
          reject(err);
        }
      });
    }));

  console.log('[ensureLogin] 最终使用的code:', code, typeof code);

  // 4. 调用request获取token
  console.log('[ensureLogin] 准备调用 request() 请求登录API');
  console.log('[ensureLogin] API路径:', '/api/v1/auth/wxLogin');
  console.log('[ensureLogin] 请求方法:', 'POST');
  console.log('[ensureLogin] 请求参数:', { code: String(code || '') });
  
  try {
    const res = await request({
      path: '/api/v1/auth/wxLogin',
      method: 'POST',
      data: { code: String(code || '') },
      needAuth: false
    });
    
    console.log('[ensureLogin] request 返回结果:', res);

    // 5. 检查返回结果
    if (res.code !== 0 || !res.data?.access_token) {
      console.error('[ensureLogin] 登录失败，返回结果不符合预期:', res);
      throw new Error(res.msg || JSON.stringify(res));
    }

    // 6. 保存token到Storage
    const accessToken = res.data.access_token;
    console.log('[ensureLogin] 登录成功，获取到token:', accessToken);
    setToken(accessToken);
    console.log('[ensureLogin] token已保存到Storage');

    // 7. 保存user信息到Storage和全局数据
    if (res.data.user) {
      const userInfo = res.data.user;
      console.log('[ensureLogin] 后端返回user信息:', userInfo);
      wx.setStorageSync('userInfo', userInfo);
      console.log('[ensureLogin] user信息已保存到Storage');
      
      // 同步到全局App
      const app = getApp();
      if (app) {
        app.globalData.userInfo = userInfo;
        console.log('[ensureLogin] user信息已同步到app.globalData');
      }
    }

    // 8. 返回token
    return accessToken;
  } catch (err) {
    console.error('[ensureLogin] 调用request失败:', err);
    throw err;
  }
}

module.exports = {
  BASE_URL,
  setBaseUrl,
  getBaseUrl,
  request,
  ensureLogin,
  getToken,
  setToken,
  clearToken,
};

