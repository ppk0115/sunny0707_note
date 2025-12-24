// pages/target/edit/edit.js
const { request } = require('../../../utils/api');

// 分类类型常量：目标相关页面使用target
const CATEGORY_TYPE = 'target';

Page({
  data: {
    targetId: null, // 目标ID，null表示新增
    title: '', // 目标标题
    description: '', // 目标描述
    type: 'once', // 目标类型（once/daily/weekly）
    category: '', // 目标分类
    categoryIndex: 0, // 分类选择器索引
    selectedCategoryName: '', // 选中的分类名称
    startDate: '', // 开始日期
    endDate: '', // 结束日期
    weekdays: [], // 每周生效日期
    totalTimes: 1, // 总需要打卡次数
    completedTimes: 0, // 已完成打卡次数
    status: 'active', // 目标状态
    categories: [], // 分类列表
    isSubmitting: false // 是否正在提交
  },
  onLoad(options) {
    this.targetId = options.id || null;
    this.loadCategories();
    
    // 初始化默认日期
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    this.setData({
      startDate: todayStr,
      endDate: todayStr
    });
    
    if (this.targetId) {
      this.loadTargetData();
    }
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
        let categoryIndex = 0;
        let selectedCategoryName = '';
        let selectedCategory = '';
        
        // 查找"未分类"分类
        const uncategorized = categories.find(cat => cat.name === '未分类');
        
        if (uncategorized) {
          // 如果是新增目标，默认使用"未分类"分类
          if (!this.targetId) {
            selectedCategory = uncategorized.id;
            selectedCategoryName = uncategorized.name;
          } else if (!this.data.category) {
            // 如果是编辑目标但没有选中分类，默认使用"未分类"分类
            selectedCategory = uncategorized.id;
            selectedCategoryName = uncategorized.name;
          } else {
            // 如果已经有选中的分类，使用现有分类
            selectedCategory = this.data.category;
            // 查找现有分类的名称
            const existingCategory = categories.find(cat => cat.id === selectedCategory);
            selectedCategoryName = existingCategory ? existingCategory.name : '';
          }
          
          // 计算索引
          for (let i = 0; i < categories.length; i++) {
            if (categories[i].id === selectedCategory) {
              categoryIndex = i;
              break;
            }
          }
        }
        
        this.setData({
          categories,
          categoryIndex,
          selectedCategoryName,
          category: selectedCategory
        });
      }
    })
    .catch(err => {
      console.error('加载分类失败：', err);
    });
  },
  // 加载目标数据（编辑模式）
  loadTargetData() {
    // 调用本地API获取目标详情
    request({
      path: `/api/v1/targets/${this.targetId}`,
      method: 'GET'
    })
    .then(res => {
      if (res.code === 0) {
        const target = res.data;
        let weekdays = target.weekdays || [];
        if (typeof weekdays === 'string' && weekdays.length > 0) {
          weekdays = weekdays.split(',').map(n => parseInt(n, 10)).filter(n => !isNaN(n));
        }
        this.setData({
          title: target.title,
          description: target.content,
          type: target.type,
          category: target.categoryId,
          startDate: target.startDate,
          endDate: target.endDate,
          weekdays,
          totalTimes: target.totalTimes,
          completedTimes: target.completedTimes,
          status: target.status
        });
        // 重新计算分类索引和名称
        this.loadCategories();
      } else {
        throw new Error(res.msg || '加载目标失败');
      }
    })
    .catch(err => {
      console.error('加载目标数据失败：', err);
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    });
  },
  // 标题输入
  onTitleInput(e) {
    this.setData({
      title: e.detail.value
    });
  },
  // 描述输入
  onDescriptionInput(e) {
    this.setData({
      description: e.detail.value
    });
  },
  // 目标类型选择
  onTypeChange(e) {
    this.setData({
      type: e.detail.value
    });
  },
  // 分类选择
  onCategoryChange(e) {
    const categoryIndex = e.detail.value;
    const category = this.data.categories[categoryIndex]?.id || '';
    const selectedCategoryName = this.data.categories[categoryIndex]?.name || '';
    
    this.setData({
      categoryIndex,
      category,
      selectedCategoryName
    });
  },
  // 开始日期选择
  onStartDateChange(e) {
    this.setData({
      startDate: e.detail.value
    });
  },
  // 结束日期选择
  onEndDateChange(e) {
    this.setData({
      endDate: e.detail.value
    });
  },
  // 每周生效日期选择
  onWeekdayChange(e) {
    const index = e.currentTarget.dataset.index;
    let weekdays = [...this.data.weekdays];
    
    // 检查是否已经选中
    let isSelected = false;
    for (let i = 0; i < weekdays.length; i++) {
      if (weekdays[i] === index) {
        isSelected = true;
        // 取消选择
        weekdays.splice(i, 1);
        break;
      }
    }
    
    // 如果未选中，添加到数组中
    if (!isSelected) {
      weekdays.push(index);
      // 排序
      weekdays.sort(function(a, b) { return a - b; });
    }
    
    this.setData({
      weekdays
    });
  },
  // 检查星期几是否被选中
  isWeekdaySelected(day) {
    for (let i = 0; i < this.data.weekdays.length; i++) {
      if (this.data.weekdays[i] === day) {
        return true;
      }
    }
    return false;
  },
  // 总次数输入
  onTotalTimesInput(e) {
    const value = parseInt(e.detail.value);
    this.setData({
      totalTimes: isNaN(value) ? 1 : Math.max(1, value)
    });
  },
  // 保存目标
  saveTarget() {
    // 表单验证
    if (!this.data.title.trim()) {
      wx.showToast({
        title: '请输入目标标题',
        icon: 'none'
      });
      return;
    }
    
    if (this.data.type === 'weekly' && this.data.weekdays.length === 0) {
      wx.showToast({
        title: '请至少选择一个生效日期',
        icon: 'none'
      });
      return;
    }
    
    this.setData({ isSubmitting: true });
    
    // 构建目标数据
    const targetData = {
      title: this.data.title.trim(),
      content: this.data.description.trim(),
      categoryId: this.data.category,
      type: this.data.type,
      weekdays: this.data.weekdays,
      startDate: this.data.startDate,
      endDate: this.data.endDate,
      totalTimes: this.data.totalTimes
    };
    
    let requestOptions;
    if (this.targetId) {
      // 编辑模式：更新目标
      requestOptions = {
        path: `/api/v1/targets/${this.targetId}`,
        method: 'PUT',
        data: targetData
      };
    } else {
      // 新增模式：添加目标
      requestOptions = {
        path: '/api/v1/targets',
        method: 'POST',
        data: targetData
      };
    }
    
    // 调用本地API保存目标
    request(requestOptions)
    .then(res => {
      if (res.code === 0) {
        wx.showToast({
          title: this.targetId ? '更新成功' : '保存成功',
          icon: 'success'
        });
        // 保存成功后返回上一页
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        throw new Error(res.msg || (this.targetId ? '更新失败' : '保存失败'));
      }
    })
    .catch(err => {
      console.error(this.targetId ? '更新目标失败：' : '保存失败：', err);
      wx.showToast({
        title: this.targetId ? '更新失败' : '保存失败',
        icon: 'none'
      });
      this.setData({ isSubmitting: false });
    });
  },
  // 取消编辑
  cancelEdit() {
    wx.navigateBack();
  }
});
