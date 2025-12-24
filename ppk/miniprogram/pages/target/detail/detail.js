// pages/target/detail/detail.js
const { request } = require('../../../utils/api');

// 分类类型常量：目标相关页面使用target
const CATEGORY_TYPE = 'target';

Page({
  data: {
    targetId: null, // 目标ID
    target: null, // 当前目标
    categories: [], // 分类列表
    checkins: [], // 打卡记录
    isLoading: true, // 是否正在加载
    todayCheckin: null, // 今日打卡记录
    categoryIndex: 0, // 分类选择器索引
    targetCategoryName: '未分类', // 目标分类名称
    targetTimeText: '' // 格式化的时间文本
  },
  onLoad(options) {
    this.targetId = options.id;
    this.loadTargetDetail();
    this.loadCategories();
    this.loadCheckins();
    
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
  // 加载目标详情
  loadTargetDetail() {
    // 调用本地API获取目标详情
    request({
      path: `/api/v1/targets/${this.targetId}`,
      method: 'GET'
    })
    .then(res => {
      if (res.code === 0) {
        const target = {
          ...res.data,
          description: res.data.content || ''
        };
        this.setData({
          target
        });
        // 目标数据加载完成后，更新目标信息
        this.updateTargetInfo();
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
  // 加载分类列表
  loadCategories() {
    console.log('[CATEGORY]', CATEGORY_TYPE, 'requesting category');
    
    request({
      path: `/api/v1/category?type=${CATEGORY_TYPE}`,
      method: 'GET',
      needAuth: true
    })
    .then(res => {
      if (res.code === 0) {
        this.setData({
          categories: res.data
        });
        // 分类加载完成后，更新目标信息
        if (this.data.target) {
          this.updateTargetInfo();
        }
      }
    })
    .catch(err => {
      console.error('加载分类失败：', err);
    });
  },
  // 获取分类名称
  getCategoryName(categoryId) {
    if (!categoryId || !this.data.categories) return '未分类';
    for (let i = 0; i < this.data.categories.length; i++) {
      if (this.data.categories[i].id === categoryId) {
        return this.data.categories[i].name;
      }
    }
    return '未分类';
  },
  // 更新目标信息（分类名称和时间文本）
  updateTargetInfo() {
    if (!this.data.target) return;
    
    // 更新分类名称
    const categoryName = this.getCategoryName(this.data.target.categoryId);
    
    // 更新时间文本
    let timeText = '';
    if (this.data.target.type === 'once') {
      timeText = this.data.target.endDate || '';
    } else if (this.data.target.type === 'daily') {
      timeText = '每日';
    } else {
      // 处理每周目标的星期几
      const weekdayMap = ['日','一','二','三','四','五','六'];
      let weekdays = this.data.target.weekdays;
      if (typeof weekdays === 'string' && weekdays.length > 0) {
        weekdays = weekdays.split(',').map(n => parseInt(n, 10)).filter(n => !isNaN(n));
      }
      const weekdaysText = weekdays ? weekdays.map(day => weekdayMap[day]).join('、') : '';
      timeText = weekdaysText;
    }
    
    let categoryIndex = 0;
    if (this.data.categories && this.data.categories.length > 0) {
      const idx = this.data.categories.findIndex(
        (cat) => cat.id === this.data.target.categoryId
      );
      if (idx >= 0) categoryIndex = idx;
    }

    this.setData({
      targetCategoryName: categoryName,
      targetTimeText: timeText,
      categoryIndex
    });
  },
  // 加载打卡记录
  loadCheckins() {
    this.setData({ isLoading: true });
    request({
      path: `/api/v1/targets/${this.targetId}/checkins`,
      method: 'GET'
    })
    .then(res => {
      if (res.code !== 0) throw new Error(res.msg || '加载打卡记录失败');

      const checkins = res.data || [];
      const today = new Date().toDateString();
      const todayCheckin = checkins.find(checkin => {
        const checkinDate = new Date(checkin.checkinDate).toDateString();
        return checkinDate === today;
      });

      this.setData({
        checkins,
        todayCheckin,
        isLoading: false
      });
    })
    .catch(err => {
      console.error('加载打卡记录失败：', err);
      this.setData({ isLoading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    });
  },
  // 标题输入事件
  onTitleInput(e) {
    const title = e.detail.value;
    this.setData({
      'target.title': title
    });
  },
  // 描述输入事件
  onDescriptionInput(e) {
    const description = e.detail.value;
    this.setData({
      'target.description': description
    });
  },
  // 分类选择事件
  onCategoryChange(e) {
    const categoryIndex = e.detail.value;
    const selectedCategory = this.data.categories[categoryIndex];
    this.setData({
      categoryIndex,
      targetCategoryName: selectedCategory.name,
      'target.categoryId': selectedCategory.id
    });
  },
  // 每日打卡次数输入事件
  onTotalTimesChange(e) {
    const totalTimes = parseInt(e.detail.value) || 1;
    this.setData({
      'target.totalTimes': totalTimes
    });
  },
  // 目标类型选择事件
  onTypeChange(e) {
    const type = e.detail.value;
    this.setData({
      'target.type': type
    });
    // 更新目标信息，确保类型变化后时间文本正确显示
    this.updateTargetInfo();
  },
  // 保存修改
  saveTarget() {
    if (!this.data.target.title.trim()) {
      wx.showToast({
        title: '请输入目标标题',
        icon: 'none'
      });
      return;
    }
    
    wx.showLoading({
      title: '保存中...',
    });
    
    // 构建更新数据
    const updateData = {
      title: this.data.target.title,
      content: this.data.target.description,
      type: this.data.target.type,
      categoryId: this.data.target.categoryId,
      totalTimes: this.data.target.totalTimes
    };
    
    // 调用本地API更新目标
    request({
      path: `/api/v1/targets/${this.targetId}`,
      method: 'PUT',
      data: updateData
    })
    .then(res => {
      if (res.code === 0) {
        wx.hideLoading();
        wx.showToast({
          title: '保存成功',
          icon: 'success'
        });
      } else {
        throw new Error(res.msg || '保存失败');
      }
    })
    .catch(err => {
      console.error('保存失败：', err);
      wx.hideLoading();
      wx.showToast({
        title: '保存失败，请重试',
        icon: 'none'
      });
    });
  },

  // 删除目标
  deleteTarget() {
    wx.showModal({
      title: '提示',
      content: '确定要删除这个目标吗？',
      success: (res) => {
        if (res.confirm) {
          // 调用本地API删除目标
          request({
            path: `/api/v1/targets/${this.targetId}`,
            method: 'DELETE'
          })
          .then(res => {
            if (res.code === 0) {
              wx.showToast({
                title: '删除成功',
                icon: 'success'
              });
              // 删除成功后返回列表页
              setTimeout(() => {
                wx.navigateBack();
              }, 1500);
            } else {
              throw new Error(res.msg || '删除失败');
            }
          })
          .catch(err => {
            console.error('删除目标失败：', err);
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            });
          });
        }
      }
    });
  },
  // 格式化日期
  formatDate(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
  },
  // 自定义分享给朋友
  onShareAppMessage() {
    const { target } = this.data;
    return {
      title: target ? target.title : '我的目标',
      path: `/pages/target/detail/detail?id=${this.targetId}`,
      imageUrl: '/images/share-cover.png'
    };
  },
  // 自定义分享到朋友圈
  onShareTimeline() {
    const { target } = this.data;
    return {
      title: target ? target.title : '我的目标',
      query: `id=${this.targetId}`,
      imageUrl: '/images/share-cover.png'
    };
  }
});
