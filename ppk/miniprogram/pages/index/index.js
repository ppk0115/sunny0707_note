// index.js
Page({
  data: {
  },
  onLoad() {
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
  // 跳转到笔记列表
  goToNoteList() {
    wx.switchTab({
      url: '/pages/note/list/list'
    });
  },
  // 跳转到目标列表
  goToTargetList() {
    wx.switchTab({
      url: '/pages/target/list/list'
    });
  },
  // 自定义分享给朋友
  onShareAppMessage() {
    return {
      title: '记事小程序 - 记录生活，实现目标',
      path: '/pages/index/index',
      imageUrl: '/images/share-cover.png'
    };
  },
  // 自定义分享到朋友圈
  onShareTimeline() {
    return {
      title: '记事小程序 - 记录生活，实现目标',
      query: '',
      imageUrl: '/images/share-cover.png'
    };
  }
});
