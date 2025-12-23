// app.js
App({
  globalData: {
    userInfo: null // 用户信息
  },
  
  onLaunch: function () {
    // 检查用户登录状态（优先级最高）
    this.checkLoginStatus();
  },
  
  /**
   * 检查用户登录状态
   */
  checkLoginStatus: function() {
    // 1. 从本地存储获取token和userInfo
    const token = wx.getStorageSync('token');
    const userInfo = wx.getStorageSync('userInfo');

    // 2. 如果token和userInfo都存在，直接进入首页
    if (token && userInfo) {
      this.globalData.userInfo = userInfo;
      wx.reLaunch({ url: '/pages/note/list/list' });
      return;
    }

    // 3. 没有token或userInfo，跳转到登录页
    wx.redirectTo({ url: '/pages/login/login' });
  },
});
