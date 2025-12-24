// pages/target/list/list.js
const { request } = require('../../../utils/api');

// 分类类型常量：目标相关页面使用target
const CATEGORY_TYPE = 'target';

Page({
  data: {
    targets: [], // 目标列表
    filteredTargets: [], // 按日期过滤后的目标列表
    categories: [], // 分类列表
    selectedCategory: '', // 选中的分类ID
    selectedCategoryIndex: 0, // 选中的分类索引
    selectedCategoryName: '', // 选中的分类名称
    selectedStatus: 'all', // 选中的状态（all/active/completed/expired）
    selectedStatusIndex: 0, // 选中的状态索引
    isLoading: false, // 是否正在加载
    dateList: [], // 日期列表
    selectedDate: '', // 选中的日期
    currentDate: '', // 当前日期
    startDate: '', // 开始日期
    endDate: '', // 结束日期
    scrollLeft: 0 // 日期滚动条位置
  },
  onLoad() {
    this.initDateList();
    this.loadTargets();
    this.loadCategories();
    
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
  // 初始化日期列表
  initDateList() {
    const today = new Date();
    const currentDate = this.formatDate(today);
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    
    // 生成一个月的日期列表
    const dateList = [];
    const startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    const endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    let todayIndex = 0;
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = this.formatDate(d);
      dateList.push({
        date: dateStr,
        day: d.getDate(),
        month: d.getMonth() + 1,
        weekday: this.getWeekday(d)
      });
      
      // 记录今天的索引
      if (dateStr === currentDate) {
        todayIndex = dateList.length - 1;
      }
    }
    
    this.setData({
      dateList,
      selectedDate: currentDate,
      currentDate,
      startDate: this.formatDate(startDate),
      endDate: this.formatDate(endDate)
    });
    
    // 等待DOM更新后滚动到今天的位置
    setTimeout(() => {
      const query = wx.createSelectorQuery();
      query.selectAll('.date-item').boundingClientRect();
      query.select('.date-scroll-view').boundingClientRect();
      query.exec(res => {
        if (res && res[0] && res[0][todayIndex] && res[1]) {
          const todayItem = res[0][todayIndex];
          const scrollView = res[1];
          
          // 计算滚动位置，使今天的日期居中显示
          const scrollLeft = todayItem.left - scrollView.width / 2 + todayItem.width / 2;
          
          // 使用数据绑定的方式设置scroll-left
          this.setData({
            scrollLeft: scrollLeft
          });
        }
      });
    }, 50);
  },
  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  // 获取星期几
  getWeekday(date) {
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    return weekdays[date.getDay()];
  },
  // 日期选择事件
  onDateSelect(e) {
    const selectedDate = e.currentTarget.dataset.date;
    this.setData({
      selectedDate
    });
    this.filterTargetsByDate();
  },
  // 按日期过滤目标
  filterTargetsByDate() {
    const { targets, selectedDate } = this.data;
    const selectedDateObj = new Date(selectedDate);
    const selectedDateStr = this.formatDate(selectedDateObj);
    
    console.log('过滤参数：', { selectedDate, selectedDateObj });
    console.log('所有目标：', targets);
    
    // 过滤出所选日期需要打卡的目标
    const filteredTargets = targets.filter(target => {
      console.log('检查目标：', target);
      
      // 检查日期范围：所选日期必须在开始日期和结束日期之间（包括开始和结束日期）
      const startDateStr = target.startDate ? this.formatDate(new Date(target.startDate)) : '';
      const endDateStr = target.endDate ? this.formatDate(new Date(target.endDate)) : '';
      
      let isInDateRange = true;
      if (startDateStr && selectedDateStr < startDateStr) {
        isInDateRange = false;
      }
      if (endDateStr && selectedDateStr > endDateStr) {
        isInDateRange = false;
      }
      
      if (!isInDateRange) {
        console.log('目标不在日期范围内，不显示');
        return false;
      }
      
      // 每日目标：每天都需要打卡（在日期范围内）
      if (target.type === 'daily') {
        console.log('每日目标，显示');
        return true;
      }
      
      // 一次性目标：在日期范围内的任何一天都可以打卡
      if (target.type === 'once') {
        console.log('一次性目标，检查日期范围：', target.startDate, target.endDate, selectedDate);
        // 由于前面已经检查过日期范围（isInDateRange），所以这里直接返回true
        // 一次性目标在其开始和结束日期之间的任何一天都可以打卡
        console.log('一次性目标结果：', true);
        return true;
      }
      
      // 每周目标：在指定的星期几需要打卡
      if (target.type === 'weekly') {
        const selectedDay = selectedDateObj.getDay();
        console.log('每周目标，检查星期几：', target.weekdays, selectedDay);
        const result = target.weekdays && target.weekdays.includes(selectedDay);
        console.log('每周目标结果：', result);
        return result;
      }
      
      console.log('其他类型，不显示');
      return false;
    });
    
    console.log('过滤结果：', filteredTargets);
    
    this.setData({
      filteredTargets
    });
  },
  // 日期滚动事件
  onDateScroll(e) {
    // 可以在这里添加滚动相关的逻辑
  },
  onShow() {
    // 页面显示时重新加载数据，确保数据最新
    this.loadTargets();
    this.loadCategories();
  },
  // 加载目标列表
  loadTargets() {
    this.setData({ isLoading: true });
    
    // 构建查询参数
    let queryParams = '';
    
    // 分类筛选
    if (this.data.selectedCategory) {
      queryParams += `&categoryId=${this.data.selectedCategory}`;
    }
    
    // 状态筛选
    if (this.data.selectedStatus !== 'all') {
      let statusMap = {
        'active': 0,
        'completed': 1,
        'expired': 2
      };
      queryParams += `&status=${statusMap[this.data.selectedStatus]}`;
    }
    
    // 添加前缀问号（如果有参数）
    if (queryParams) {
      queryParams = '?' + queryParams.substring(1);
    }
    
    // 调用本地API获取目标列表
    request({
      path: `/api/v1/targets${queryParams}`,
      method: 'GET'
    })
    .then(res => {
      if (res.code === 0) {
        const targets = res.data;
        const statusMap = {
          0: { key: 'active', label: '进行中' },
          1: { key: 'completed', label: '已完成' },
          2: { key: 'expired', label: '已过期' }
        };
        
        // 处理目标数据，添加分类名称和格式化的时间文本
        const processedTargets = targets.map(target => {
          let weekdays = target.weekdays;
          if (typeof weekdays === 'string' && weekdays.length > 0) {
            weekdays = weekdays.split(',').map(n => parseInt(n, 10)).filter(n => !isNaN(n));
          }

          // 获取分类名称
          let categoryName = '未分类';
          if (this.data.categories) {
            const category = this.data.categories.find(c => c.id === target.categoryId);
            if (category) {
              categoryName = category.name;
            }
          }
          
          // 格式化时间文本
          let timeText = '';
          if (target.type === 'once') {
            timeText = '截止: ' + (target.endDate || '');
          } else if (target.type === 'daily') {
            timeText = '每日';
          } else {
            // 处理每周目标的星期几
            const weekdayMap = ['日','一','二','三','四','五','六'];
            const weekdaysText = weekdays ? weekdays.map(day => weekdayMap[day]).join('、') : '';
            timeText = '每周' + weekdaysText;
          }

          const statusInfo = statusMap[target.status] || statusMap[0];
          
          return {
            ...target,
            weekdays,
            categoryName,
            timeText,
            statusKey: statusInfo.key,
            statusLabel: statusInfo.label
          };
        });
        
        this.setData({
          targets: processedTargets,
          isLoading: false
        });
        
        // 加载目标后立即进行日期过滤
        this.filterTargetsByDate();
      } else {
        throw new Error(res.msg || '加载目标失败');
      }
    })
    .catch(err => {
      console.error('加载目标失败：', err);
      this.setData({ isLoading: false });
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
        const categories = res.data;
        let selectedCategoryIndex = 0;
        let selectedCategoryName = '';
        
        // 如果已经有选中的分类，计算对应的索引和名称
        if (this.data.selectedCategory) {
          for (let i = 0; i < categories.length; i++) {
            if (categories[i].id === this.data.selectedCategory) {
              selectedCategoryIndex = i;
              selectedCategoryName = categories[i].name;
              break;
            }
          }
        }
        
        // 计算状态索引
        const statusList = ['all', 'active', 'completed', 'expired'];
        const selectedStatusIndex = statusList.indexOf(this.data.selectedStatus);
        
        this.setData({
          categories,
          selectedCategoryIndex,
          selectedCategoryName,
          selectedStatusIndex
        });
      }
    })
    .catch(err => {
      console.error('加载分类失败：', err);
    });
  },
  // 跳转到新增目标页面
  goToAddTarget() {
    wx.navigateTo({
      url: '/pages/target/edit/edit'
    })
  },

  // 跳转到分类管理页面
  goToCategoryManage() {
    wx.navigateTo({
      url: '/pages/profile/categories/categories'
    })
  },
  // 跳转到目标详情页面
  goToTargetDetail(e) {
    const targetId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/target/detail/detail?id=${targetId}`
    });
  },
  // 分类选择
  onCategoryChange(e) {
    const selectedCategoryIndex = e.detail.value;
    const selectedCategory = this.data.categories[selectedCategoryIndex]?.id || '';
    const selectedCategoryName = this.data.categories[selectedCategoryIndex]?.name || '';
    
    this.setData({
      selectedCategoryIndex,
      selectedCategory,
      selectedCategoryName
    });
    this.loadTargets();
  },
  // 状态选择
  onStatusChange(e) {
    const selectedStatusIndex = e.detail.value;
    const statusList = ['all', 'active', 'completed', 'expired'];
    const selectedStatus = statusList[selectedStatusIndex] || 'all';
    
    this.setData({
      selectedStatusIndex,
      selectedStatus
    });
    this.loadTargets();
  },
  // 长按目标项，弹出操作菜单
  onTargetLongPress(e) {
    const targetId = e.currentTarget.dataset.id;
    const target = e.currentTarget.dataset.item;
    
    wx.showActionSheet({
      itemList: ['编辑目标'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 编辑目标
          wx.navigateTo({
            url: `/pages/target/edit/edit?id=${targetId}`
          });
        }
      },
      fail: (err) => {
        console.error('弹出菜单失败：', err);
      }
    });
  },
  // 直接打卡功能
  onDirectCheckin(e) {
    // catchtap会自动阻止事件冒泡，无需调用e.stopPropagation()
    
    const targetId = e.currentTarget.dataset.id;
    const target = e.currentTarget.dataset.item;
    
    // 检查是否已经完成
    if (target.completedTimes >= target.totalTimes) {
      wx.showToast({
        title: '目标已完成',
        icon: 'none'
      });
      return;
    }
    
    // 调用本地API进行打卡
    request({
      path: `/api/v1/targets/${targetId}/checkin`,
      method: 'POST'
    })
    .then(res => {
      if (res.code === 0) {
        // 重新加载目标列表，确保数据最新
        this.loadTargets();
      } else {
        throw new Error(res.msg || '打卡失败');
      }
    })
    .catch(err => {
      console.error('打卡失败：', err);
      // 静默失败，不显示错误提示
    });
  },
  // 刷新数据
  onPullDownRefresh() {
    this.loadTargets();
    this.loadCategories();
    wx.stopPullDownRefresh();
  },
  // 自定义分享给朋友
  onShareAppMessage() {
    return {
      title: '我的目标列表',
      path: '/pages/target/list/list',
      imageUrl: '/images/share-cover.png'
    };
  },
  // 自定义分享到朋友圈
  onShareTimeline() {
    return {
      title: '我的目标列表',
      query: '',
      imageUrl: '/images/share-cover.png'
    };
  }
});
