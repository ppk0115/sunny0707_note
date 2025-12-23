// pages/note/edit/edit.js
const { request } = require('../../../utils/api');

Page({
  data: {
    noteId: null, // 笔记ID，null表示新增
    title: '', // 笔记标题
    content: '', // 笔记内容
    category: '', // 笔记分类
    categoryIndex: 0, // 分类选择器的索引
    categories: [], // 分类列表
    isSubmitting: false // 是否正在提交
  },
  onLoad(options) {
    this.noteId = options.id || null;
    this.loadCategories();
    if (this.noteId) {
      this.loadNoteData();
    }
  },
  // 加载分类列表
  loadCategories() {
  request({
    path: '/api/v1/category?type=note',
    method: 'GET'
  })
  .then(res => {
    if (res.code === 0) {
      const categories = res.data;
      let categoryIndex = 0;

      // 只有新增模式才设默认值
      if (!this.noteId) {
        const uncategorized = categories.find(c => c.name === '未分类');
        if (uncategorized) {
          this.setData({ category: uncategorized.id });
          categoryIndex = categories.findIndex(c => c.id === uncategorized.id);
        }
      } else {
        // 编辑模式：根据 note.categoryId 计算 index
        const currentId = this.data.category;
        if (currentId != null) {
          const idx = categories.findIndex(c => c.id === currentId);
          if (idx >= 0) categoryIndex = idx;
        }
      }

      this.setData({
        categories,
        categoryIndex
      });
    }
  });
},

  // 加载笔记数据（编辑模式）
  loadNoteData() {
    // 调用本地API获取笔记详情
    request({
      path: `/api/v1/notes/${this.noteId}`,
      method: 'GET'
    })
    .then(res => {
      console.log('[NOTE API] 笔记详情', res);
      if (res.code === 0) {
        const note = res.data;
        this.setData({
          title: note.title,
          content: note.content,
          category: note.categoryId
        });
        

      } else {
        throw new Error(res.msg || '加载笔记失败');
      }
    })
    .catch(err => {
      console.error('加载笔记数据失败：', err);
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
  // 内容输入
  onContentInput(e) {
    this.setData({
      content: e.detail.value
    });
  },
  // 分类选择
  onCategoryChange(e) {
    const categoryIndex = e.detail.value;
    const category = this.data.categories[categoryIndex]?.id || '';
    this.setData({
      categoryIndex,
      category
    });
  },
  // 保存笔记
  saveNote() {
    // 表单验证
    if (!this.data.title.trim()) {
      wx.showToast({
        title: '请输入标题',
        icon: 'none'
      });
      return;
    }
    
    if (!this.data.content.trim()) {
      wx.showToast({
        title: '请输入内容',
        icon: 'none'
      });
      return;
    }
    
    this.setData({ isSubmitting: true });
    
    // 构建笔记数据
    const noteData = {
      categoryId: this.data.category || null,  // "" → null
      title: this.data.title.trim(),
      content: this.data.content.trim() || ''
    };
    
    let requestOptions;
    if (this.noteId) {
      // 编辑模式：更新笔记
      requestOptions = {
        path: `/api/v1/notes/${this.noteId}`,
        method: 'PUT',
        data: noteData
      };
    } else {
      // 新增模式：添加笔记
      requestOptions = {
        path: '/api/v1/notes',
        method: 'POST',
        data: noteData
      };
    }
    
    // 调用本地API保存笔记
    request(requestOptions)
    .then(res => {
      console.log('[NOTE API] 保存笔记', res);
      if (res.code === 0) {
        wx.showToast({
          title: this.noteId ? '更新成功' : '保存成功',
          icon: 'success'
        });
        // 保存成功后返回上一页
        setTimeout(() => wx.navigateBack(), 800);
      } else {
        throw new Error(res.msg || (this.noteId ? '更新失败' : '保存失败'));
      }
    })
    .catch(err => {
      console.error(this.noteId ? '更新笔记失败：' : '保存笔记失败：', err);
      wx.showToast({
        title: this.noteId ? '更新失败' : '保存失败',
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