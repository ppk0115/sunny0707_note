// pages/note/detail/detail.js
const { request } = require('../../../utils/api');

Page({
  data: {
    note: null, // 当前笔记
    categories: [], // 分类列表
    categoryName: '未分类', // 当前笔记分类名称
    isLoading: true // 是否正在加载
  },
  onLoad(options) {
    this.noteId = options.id;
    const id = options.id;
    // 先加载分类，再加载笔记详情
    this.loadCategories(id);
    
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
  // 加载笔记详情
  loadNoteDetail(id) {
    console.log("loading note detail id:", id);
    this.setData({ isLoading: true });
    
    // 调用本地API获取笔记详情
    request({
      path: `/api/v1/notes/${id}`,
      method: 'GET'
    })
    .then(res => {
      console.log('[NOTE API] 笔记详情', res);
      if (res.code === 0) {
        const note = res.data;
        // 计算分类名称
        const categoryName = this.getCategoryName(note.categoryId);
        // 格式化时间
        const formattedCreateTime = this.formatTime(note.createTime);
        const formattedUpdateTime = note.updateTime ? this.formatTime(note.updateTime) : formattedCreateTime;
        // 计算字数
        const wordCount = this.calculateWordCount(note.content);
        
        this.setData({
          note: note,
          categoryName,
          formattedCreateTime,
          formattedUpdateTime,
          wordCount,
          isLoading: false
        });
      } else {
        throw new Error(res.msg || '加载笔记失败');
      }
    })
    .catch(err => {
      console.error('加载笔记详情失败：', err);
      this.setData({ isLoading: false });
      wx.showToast({
        title: '加载失败',
        icon: 'none'
      });
    });
  },
  
  // 格式化时间
  formatTime(time) {
    if (!time) return '';
    const date = new Date(time);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
  },
  
  // 计算字数
  calculateWordCount(content) {
    if (!content) return 0;
    // 去除空格和换行符，然后计算长度
    return content.replace(/\s/g, '').length;
  },
  // 加载分类列表
  loadCategories(id) {
    // 调用本地API获取分类列表
    request({
      path: '/api/v1/category?type=note',
      method: 'GET'
    })
    .then(res => {
      console.log('[NOTE API] 分类列表', res);
      if (res.code === 0) {
        this.setData({
          categories: res.data
        });
      }
      // 分类加载完成后，再加载笔记详情
      this.loadNoteDetail(id);
    })
    .catch(err => {
      console.error('加载分类失败：', err);
      // 即使分类加载失败，也尝试加载笔记详情
      this.loadNoteDetail(id);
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
  // 跳转到编辑页面
  goToEdit() {
    wx.navigateTo({
      url: `/pages/note/edit/edit?id=${this.noteId}`
    });
  },
  // 删除笔记
  deleteNote() {
    wx.showModal({
      title: '提示',
      content: '确定要删除这条笔记吗？',
      success: (res) => {
        if (res.confirm) {
          // 调用本地API删除笔记
          request({
            path: `/api/v1/notes/${this.noteId}`,
            method: 'DELETE'
          })
          .then(res => {
            console.log('[NOTE API] 删除笔记', res);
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
            console.error('删除笔记失败：', err);
            wx.showToast({
              title: '删除失败',
              icon: 'none'
            });
          });
        }
      }
    });
  },
  // 自定义分享给朋友
  onShareAppMessage() {
    const { note } = this.data;
    return {
      title: note ? note.title : '我的笔记',
      path: `/pages/note/detail/detail?id=${this.noteId}`,
      imageUrl: '/images/share-cover.png'
    };
  },
  // 自定义分享到朋友圈
  onShareTimeline() {
    const { note } = this.data;
    return {
      title: note ? note.title : '我的笔记',
      query: `id=${this.noteId}`,
      imageUrl: '/images/share-cover.png'
    };
  }
});