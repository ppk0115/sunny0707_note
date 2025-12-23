// pages/profile/index/index.js
Page({
  data: {
    userInfo: {
      nickName: '用户',
      avatarUrl: '/images/avatar.png',
      openid: ''
    },
    stats: {
      notesCount: 0,
      targetsCount: 0,
      completedTargetsCount: 0
    },
    isLoading: false,
    // 微信同步选项
    isWechatAvatar: false,
    isWechatNickname: false,
    // 昵称编辑弹窗
    showNicknameModal: false,
    newNickname: ''
  },
  onLoad() {
    this.loadUserInfo();
    this.loadStats();
    
    // 显示分享按钮
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
      success(res) {
        console.log('显示分享菜单成功', res);
      },
      fail(err) {
        console.error('显示分享菜单失败', err);
      }
    });
  },
  onShow() {
    // 页面显示时重新加载数据，确保数据最新
    this.loadUserInfo();
    this.loadStats();
  },
  // 加载用户信息
  loadUserInfo() {
    const app = getApp();
    if (app.globalData.userInfo) {
      this.setData({
        userInfo: {
          nickName: app.globalData.userInfo.nickName,
          avatarUrl: app.globalData.userInfo.avatarUrl,
          openid: app.globalData.userInfo.openid
        }
      });
    }
  },
  // 加载统计数据
  loadStats() {
    this.setData({ isLoading: true });
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.userInfo.openid;
    
    // 统计笔记数量
    const getNotesCount = db.collection('notes').where({ openid }).count();
    
    // 统计目标总数
    const getTargetsCount = db.collection('targets').where({ openid }).count();
    
    // 统计已完成目标数量
    const getCompletedTargetsCount = db.collection('targets')
      .where({ 
        openid, 
        status: 'completed' 
      })
      .count();
    
    // 并行执行所有统计查询
    Promise.all([getNotesCount, getTargetsCount, getCompletedTargetsCount])
      .then(results => {
        this.setData({
          stats: {
            notesCount: results[0].total,
            targetsCount: results[1].total,
            completedTargetsCount: results[2].total
          },
          isLoading: false
        });
      })
      .catch(err => {
        console.error('加载统计数据失败：', err);
        this.setData({ isLoading: false });
      });
  },
  // 选择头像
  chooseAvatar() {
    wx.chooseImage({
      count: 1,
      sizeType: ['original', 'compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFilePaths[0];
        this.updateAvatar(tempFilePath);
      },
      fail: (err) => {
        console.error('选择头像失败：', err);
      }
    });
  },
  // 更新头像
  updateAvatar(avatarUrl) {
    wx.showLoading({
      title: '更新中...',
    });
    
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.userInfo.openid;
    
    // 更新数据库中的用户头像
    db.collection('users').where({ openid }).update({
      data: {
        avatarUrl: avatarUrl,
        updateTime: new Date()
      }
    })
    .then(() => {
      // 更新全局变量
      app.globalData.userInfo.avatarUrl = avatarUrl;
      // 更新本地存储
      wx.setStorageSync('userInfo', app.globalData.userInfo);
      // 更新页面数据
      this.setData({
        'userInfo.avatarUrl': avatarUrl
      });
      wx.hideLoading();
      wx.showToast({
        title: '头像更新成功',
        icon: 'success'
      });
    })
    .catch(err => {
      console.error('更新头像失败：', err);
      wx.hideLoading();
      wx.showToast({
        title: '更新失败',
        icon: 'none'
      });
    });
  },
  // 编辑昵称
  editNickname() {
    this.setData({
      showNicknameModal: true,
      newNickname: this.data.userInfo.nickName
    });
  },
  // 关闭昵称编辑弹窗
  closeNicknameModal() {
    this.setData({
      showNicknameModal: false
    });
  },
  // 昵称输入
  onNicknameInput(e) {
    this.setData({
      newNickname: e.detail.value
    });
  },
  // 保存昵称
  saveNickname() {
    const newNickname = this.data.newNickname.trim();
    if (!newNickname) {
      wx.showToast({
        title: '昵称不能为空',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({
      title: '更新中...',
    });
    
    const db = wx.cloud.database();
    const app = getApp();
    const openid = app.globalData.userInfo.openid;
    
    // 更新数据库中的用户昵称
    db.collection('users').where({ openid }).update({
      data: {
        nickName: newNickname,
        updateTime: new Date()
      }
    })
    .then(() => {
      // 更新全局变量
      app.globalData.userInfo.nickName = newNickname;
      // 更新本地存储
      wx.setStorageSync('userInfo', app.globalData.userInfo);
      // 更新页面数据
      this.setData({
        'userInfo.nickName': newNickname,
        showNicknameModal: false
      });
      wx.hideLoading();
      wx.showToast({
        title: '昵称更新成功',
        icon: 'success'
      });
    })
    .catch(err => {
      console.error('更新昵称失败：', err);
      wx.hideLoading();
      wx.showToast({
        title: '更新失败',
        icon: 'none'
      });
    });
  },
  // 同步微信头像
  syncWechatAvatar() {
    const app = getApp();
    // 获取微信头像（需要用户授权）
    wx.getUserProfile({
      desc: '用于同步微信头像',
      success: (res) => {
        const userInfo = res.userInfo;
        this.updateAvatar(userInfo.avatarUrl);
        this.setData({
          isWechatAvatar: true
        });
      },
      fail: (err) => {
        console.error('获取微信头像失败：', err);
        wx.showToast({
          title: '获取微信头像失败',
          icon: 'none'
        });
      }
    });
  },
  // 同步微信昵称
  syncWechatNickname() {
    const app = getApp();
    // 获取微信昵称（需要用户授权）
    wx.getUserProfile({
      desc: '用于同步微信昵称',
      success: (res) => {
        const userInfo = res.userInfo;
        this.setData({
          newNickname: userInfo.nickName
        });
        this.saveNickname();
        this.setData({
          isWechatNickname: true
        });
      },
      fail: (err) => {
        console.error('获取微信昵称失败：', err);
        wx.showToast({
          title: '获取微信昵称失败',
          icon: 'none'
        });
      }
    });
  },
  // 跳转到关于页面
  goToAbout() {
    wx.showModal({
      title: '关于',
      content: '记事小程序 v1.0.0\n\n一款简单易用的笔记和目标管理工具，帮助你记录生活和实现目标。',
      showCancel: false
    });
  },
  // 跳转到反馈页面
  goToFeedback() {
    wx.showToast({
      title: '反馈功能开发中',
      icon: 'none'
    });
  },
  // 清除缓存
  clearCache() {
    wx.showModal({
      title: '提示',
      content: '确定要清除缓存吗？',
      success: (res) => {
        if (res.confirm) {
          wx.clearStorageSync();
          wx.showToast({
            title: '缓存已清除',
            icon: 'success'
          });
        }
      }
    });
  },
  
  // 跳转到分类管理页面
  goToCategories() {
    wx.navigateTo({
      url: '/pages/profile/categories/categories'
    });
  },
  
  // 退出登录
  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除全局变量
          const app = getApp();
          app.globalData.userInfo = null;
          // 清除本地存储
          wx.removeStorageSync('userInfo');
          // 跳转到登录页面
          wx.redirectTo({
            url: '/pages/login/login'
          });
        }
      }
    });
  },
  // 自定义分享给朋友
  onShareAppMessage() {
    const { userInfo } = this.data;
    return {
      title: `${userInfo.nickName}的个人中心`,
      path: '/pages/profile/index/index',
      imageUrl: userInfo.avatarUrl || '/images/share-cover.png'
    };
  },
  // 自定义分享到朋友圈
  onShareTimeline() {
    const { userInfo } = this.data;
    return {
      title: `${userInfo.nickName}的个人中心`,
      query: '',
      imageUrl: userInfo.avatarUrl || '/images/share-cover.png'
    };
  }
});