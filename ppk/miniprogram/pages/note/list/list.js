// pages/note/list/list.js
const { request, ensureLogin } = require('../../../utils/api');

Page({
  data: {
    notes: [], // 笔记列表
    categories: [], // 分类列表
    selectedCategory: '', // 选中的分类
    selectedCategoryIndex: 0, // 选中的分类索引
    selectedCategoryName: '', // 选中的分类名称
    searchKeyword: '', // 搜索关键词
    isLoading: false, // 是否正在加载
    showOnboarding: false // 是否展示顶部引导卡片
  },
  onLoad() {
    this.checkOnboarding();
    this.loadNotes();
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
  onShow() {
    // 页面显示时重新加载数据，确保数据最新
    ensureLogin().then(() => {
      this.loadNotes();
      this.loadCategories();
    });
  },
  // 加载笔记列表
  loadNotes() {
    this.setData({ isLoading: true });
    
    // 构建查询参数
    let queryParams = '';
    if (this.data.selectedCategory) {
      queryParams += `&categoryId=${this.data.selectedCategory}`;
    }
    if (this.data.searchKeyword) {
      queryParams += `&keyword=${this.data.searchKeyword}`;
    }
    if (queryParams) {
      queryParams = '?' + queryParams.substring(1);
    }
    
    // 调用本地API获取笔记列表
    request({
      path: `/api/v1/notes${queryParams}`,
      method: 'GET'
    })
    .then(res => {
      console.log('[NOTE API]', res);
      if (res.code === 0) {
        // 处理笔记数据，添加分类名称
        const notes = res.data.map(note => {
          const content = note.content || '';
          return {
            ...note,
            title: note.title || '',
            content,
            categoryName: this.getCategoryName(note.categoryId)
          };
        });
        this.setData({
          notes,
          isLoading: false
        });
      } else {
        throw new Error(res.msg || '加载笔记失败');
      }
    })
    .catch(err => {
      console.error('加载笔记失败：', err);
      this.setData({ isLoading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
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
  // 加载分类列表
  loadCategories() {
    // 调用本地API获取分类列表
    request({
      path: '/api/v1/category?type=note',
      method: 'GET'
    })
    .then(res => {
      console.log('[NOTE API] 分类列表', res);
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
        
        this.setData({
          categories,
          selectedCategoryIndex,
          selectedCategoryName
        });
      }
    })
    .catch(err => {
      console.error('加载分类失败：', err);
    });
  },
  // 跳转到新增笔记页面
  goToAddNote() {
    wx.navigateTo({
      url: '/pages/note/edit/edit'
    })
  },

  // 跳转到分类管理页面
  goToCategoryManage() {
    wx.navigateTo({
      url: '/pages/profile/categories/categories'
    })
  },
  // 跳转到笔记详情页面
  goToNoteDetail(e) {
    const noteId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/note/detail/detail?id=${noteId}`
    });
  },
  // 搜索输入
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    });
  },
  // 搜索确认
  onSearchConfirm() {
    this.loadNotes();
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
    this.loadNotes();
  },
  // 刷新数据
  onPullDownRefresh() {
    this.loadNotes();
    this.loadCategories();
    wx.stopPullDownRefresh();
  },
  // 自定义分享给朋友
  onShareAppMessage() {
    return {
      title: '我的笔记列表',
      path: '/pages/note/list/list',
      imageUrl: '/images/share-cover.png'
    };
  },
  // 自定义分享到朋友圈
  onShareTimeline() {
    return {
      title: '我的笔记列表',
      query: '',
      imageUrl: '/images/share-cover.png'
    };
  },
  // 检查是否需要展示引导卡片
  checkOnboarding() {
    const hasSeen = wx.getStorageSync('hasSeenNoteOnboarding');
    if (!hasSeen) {
      this.setData({ showOnboarding: true });
    }
  },
  // 关闭引导卡片
  closeOnboarding() {
    this.setData({ showOnboarding: false });
    wx.setStorageSync('hasSeenNoteOnboarding', true);
  }
});
