const { ensureLogin } = require('../../utils/api');

Page({
  data: {
    canIUseGetUserProfile: false,
    testResult: ''
  },

  onLoad() {
    this.setData({
      canIUseGetUserProfile: !!wx.getUserProfile
    });
  },

  // 兼容旧按钮（如果你页面用的是 bindgetuserinfo）
  onGetUserInfo(e) {
    const userInfo = e && e.detail && e.detail.userInfo;
    if (!userInfo) {
      wx.showToast({ title: '未获取到用户信息', icon: 'none' });
      return;
    }
    this.login(userInfo);
  },

  // 如果你页面用的是 getUserProfile（推荐）
  getUserProfile() {
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        if (res && res.userInfo) this.login(res.userInfo);
      },
      fail: () => {
        wx.showToast({ title: '用户取消授权', icon: 'none' });
      }
    });
  },

  /**
   * 登录流程：
   * 1. 用户点击按钮
   * 2. wx.getUserProfile → 获取用户信息（头像、昵称）
   * 3. ensureLogin() → 后端换 token
   * 4. 将 userProfile 与后端 user 合并保存
   * 5. navigateTo / switchTab 进入首页
   */
  async login(userProfile) {
    console.log('[LOGIN] 开始登录流程');
    wx.showLoading({ title: '登录中...' });

    try {
      // 清除本地已有token，确保每次登录都调用后端API（开发测试用）
      console.log('[LOGIN] 清除本地已有token，确保调用后端API');
      wx.removeStorageSync('token');
      
      // 1. 先拿到 code
      console.log('[LOGIN] 准备调用 wx.login() 获取code');
      const code = await new Promise((resolve, reject) => {
        wx.login({
          success: (res) => {
            console.log('[LOGIN] wx.login 成功，code:', res.code);
            if (res.code) resolve(res.code);
            else reject(res);
          },
          fail: (err) => {
            console.error('[LOGIN] wx.login 失败:', err);
            reject(err);
          }
        });
      });

      // 把 code 显示到页面
      this.setData({
        testResult: 'wx.login code:\n' + code + '\n\n正在调用后端换 token...'
      });

      // 2. 调用 ensureLogin 获取 token 和后端 user 信息
      console.log('[LOGIN] 准备调用 ensureLogin() 换取token');
      const token = await ensureLogin(code);

      // 3. 显示token前30位到testResult
      this.setData({
        testResult:
          'wx.login code:\n' +
          code +
          '\n\n登录成功，token 已保存（前 30 位）：\n' +
          token.slice(0, 30) +
          '...'
      });
      console.log('[LOGIN] 登录成功，token:', token);

      // 4. 从本地存储获取后端返回的 user 信息
      let backendUser = wx.getStorageSync('userInfo') || {};
      console.log('[LOGIN] 后端返回的user信息:', backendUser);
      
      // 5. 合并用户信息：将 userProfile 与后端 user 合并保存
      const mergedUserInfo = {
        ...backendUser,
        nickname: userProfile.nickName,
        nickName: userProfile.nickName,
        avatarUrl: userProfile.avatarUrl,
        gender: userProfile.gender || 0,
        province: userProfile.province || '',
        city: userProfile.city || '',
        country: userProfile.country || '',
        updateTime: new Date()
      };
      console.log('[LOGIN] 合并后的用户信息:', mergedUserInfo);

      // 6. 保存合并后的用户信息到本地存储和全局数据
      wx.setStorageSync('userInfo', mergedUserInfo);
      const app = getApp();
      app.globalData.userInfo = mergedUserInfo;
      console.log('[LOGIN] 用户信息已保存到本地存储和全局数据');

      wx.hideLoading();
      // 7. 登录成功后跳转到主页面
      console.log('[LOGIN] 登录流程完成，准备跳转到首页');
      wx.switchTab({ url: '/pages/note/list/list' });
    } catch (err) {
      console.error('[LOGIN] 登录失败：', err);
      // 失败时把错误对象stringify后写入testResult
      this.setData({
        testResult: '登录失败：\n' + JSON.stringify(err, null, 2)
      });
      wx.hideLoading();
      wx.showToast({ title: '登录失败，请重试', icon: 'none' });
    }
  },

});
