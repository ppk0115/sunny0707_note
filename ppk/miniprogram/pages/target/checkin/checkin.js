// pages/target/checkin/checkin.js
const { request } = require('../../../utils/api');

Page({
  data: {
    targetId: null, // 目标ID
    target: null, // 目标详情
    todayCheckin: null, // 今日打卡记录
    currentTimes: 0, // 今日已打卡次数
    isSubmitting: false // 是否正在提交
  },
  onLoad(options) {
    this.targetId = options.id;
    this.loadTargetDetail();
    this.checkTodayCheckin();
  },
  // 加载目标详情
  loadTargetDetail() {
    // 调用本地API获取目标详情
    request({
      path: `/api/v1/targets/${this.targetId}`,
      method: 'GET'
    })
    .then(res => {
      if (res.code === 0) {
        const target = res.data;
        this.setData({
          target,
          currentTimes: target.todayCheckinTimes || 0
        });
      } else {
        throw new Error(res.msg || '加载目标详情失败');
      }
    })
    .catch(err => {
      console.error('加载目标详情失败：', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    });
  },
  // 检查今日是否已经打卡（本地API版本，从target对象中获取）
  checkTodayCheckin() {
    // 本地API版本中，todayCheckinTimes直接从target对象中获取
    // 这个方法现在作为占位符，实际数据在loadTargetDetail中获取
  },
  // 打卡操作
  doCheckin() {
    if (this.data.currentTimes >= this.data.target.totalTimes) {
      wx.showToast({
        title: '今日已完成所有打卡',
        icon: 'none'
      });
      return;
    }
    
    this.setData({ isSubmitting: true });
    
    // 调用本地API进行打卡
    request({
      path: `/api/v1/targets/${this.targetId}/checkin`,
      method: 'POST'
    })
    .then(res => {
      if (res.code === 0) {
        // 重新加载目标详情，获取最新状态
        return request({
          path: `/api/v1/targets/${this.targetId}`,
          method: 'GET'
        });
      } else {
        throw new Error(res.msg || '打卡失败');
      }
    })
    .then(res => {
      if (res.code === 0) {
        const target = res.data;
        
        // 更新本地数据
        this.setData({
          target,
          currentTimes: target.todayCheckinTimes || 0,
          isSubmitting: false
        });
        
        const isCompletedToday = target.todayCheckinTimes >= target.totalTimes;
        
        wx.showToast({
          title: isCompletedToday ? '今日打卡完成！' : '打卡成功',
          icon: 'success'
        });
        
        // 如果今日完成所有打卡，2秒后返回详情页
        if (isCompletedToday) {
          setTimeout(() => {
            wx.navigateBack();
          }, 2000);
        }
      } else {
        throw new Error(res.msg || '加载目标详情失败');
      }
    })
    .catch(err => {
      console.error('打卡失败：', err);
      this.setData({ isSubmitting: false });
      wx.showToast({
        title: '打卡失败',
        icon: 'none'
      });
    });
  },
  // 返回上一页
  goBack() {
    wx.navigateBack();
  }
});
