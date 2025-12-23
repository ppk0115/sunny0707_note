// pages/profile/categories/categories.js
const { request, ensureLogin } = require('../../../utils/api');

Page({
  data: {
    activeTab: 'note', // 当前选中的分类类型：note 或 target
    categories: [], // 分类列表
    isLoading: false, // 加载状态
    showModal: false, // 弹窗显示状态
    editingCategory: null, // 当前编辑的分类ID
    categoryName: '' // 分类名称输入值
  },

  onLoad(options) {
    // 初始化时确保登录并加载分类
    this.ensureLoginAndLoadCategories();
  },

  onShow() {
    // 页面显示时重新加载分类，确保数据最新
    this.loadCategories();
  },

  // 确保登录并加载分类
  async ensureLoginAndLoadCategories() {
    try {
      await ensureLogin();
      this.loadCategories();
    } catch (err) {
      console.error('登录失败：', err);
      wx.showToast({
        title: '登录失败，请重试',
        icon: 'none'
      });
    }
  },

  // 切换分类类型
  switchTab(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({
      activeTab: type
    });
    this.loadCategories();
  },

  // 加载分类列表
  loadCategories() {
    this.setData({
      isLoading: true
    });

    const currentType = this.data.activeTab;

    // 调用后端API获取分类列表
    console.log('[CATEGORY]', currentType, 'requesting category list');
    request({
      path: `/api/v1/category?type=${currentType}`,
      method: 'GET',
      needAuth: true
    })
    .then(res => {
      // 后端返回格式：{ code: 0, msg: "ok", data: [...] }
      if (res.code === 0) {
        // 格式化时间
        const formattedCategories = res.data.map(category => ({
          ...category,
          createTime: this.formatTime(category.createTime)
        }));

        this.setData({
          categories: formattedCategories,
          isLoading: false
        });
      } else {
        throw new Error(res.msg || '加载分类失败');
      }
    })
    .catch(err => {
      console.error('加载分类失败：', err);
      this.setData({
        isLoading: false
      });
      wx.showToast({
        title: '加载失败，请重试',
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
    return `${year}-${month}-${day}`;
  },

  // 打开新增分类弹窗
  addCategory() {
    this.setData({
      showModal: true,
      editingCategory: null,
      categoryName: ''
    });
  },

  // 打开编辑分类弹窗
  editCategory(e) {
    const id = e.currentTarget.dataset.id;
    const category = this.data.categories.find(cat => cat.id === id);
    if (category) {
      this.setData({
        showModal: true,
        editingCategory: id,
        categoryName: category.name
      });
    }
  },

  // 关闭弹窗
  closeModal() {
    this.setData({
      showModal: false
    });
  },

  // 输入框内容变化
  onInputChange(e) {
    this.setData({
      categoryName: e.detail.value
    });
  },

  // 确认新增/编辑分类
  confirmCategory() {
    const name = this.data.categoryName.trim();
    if (!name) {
      wx.showToast({
        title: '分类名称不能为空',
        icon: 'none'
      });
      return;
    }

    const currentType = this.data.activeTab;
    const categoryData = {
      name: name,
      type: currentType
    };

    if (this.data.editingCategory) {
      // 编辑现有分类
      console.log('[CATEGORY]', currentType, 'editing category');
      request({
        path: `/api/v1/category/${this.data.editingCategory}`,
        method: 'PUT',
        data: categoryData,
        needAuth: true
      })
      .then(res => {
        if (res.code === 0) {
          wx.showToast({
            title: '编辑成功'
          });
          this.closeModal();
          this.loadCategories();
        } else {
          throw new Error(res.msg || '编辑分类失败');
        }
      })
      .catch(err => {
        console.error('编辑分类失败：', err);
        wx.showToast({
          title: '编辑失败，请重试',
          icon: 'none'
        });
      });
    } else {
      // 新增分类
      console.log('[CATEGORY]', currentType, 'adding category');
      request({
        path: '/api/v1/category',
        method: 'POST',
        data: categoryData,
        needAuth: true
      })
      .then(res => {
        if (res.code === 0) {
          wx.showToast({
            title: '添加成功'
          });
          this.closeModal();
          this.loadCategories();
        } else {
          throw new Error(res.msg || '添加分类失败');
        }
      })
      .catch(err => {
        console.error('添加分类失败：', err);
        wx.showToast({
          title: '添加失败，请重试',
          icon: 'none'
        });
      });
    }
  },

  // 删除分类
  deleteCategory(e) {
    const id = e.currentTarget.dataset.id;
    const category = this.data.categories.find(cat => cat.id === id);
    const currentType = this.data.activeTab;

    // 检查是否为默认分类"未分类"，禁止删除
    if (category.name === '未分类') {
      wx.showToast({
        title: '默认分类不可删除',
        icon: 'none'
      });
      return;
    }

    wx.showModal({
      title: '确认删除',
      content: `确定要删除分类 "${category.name}" 吗？`,
      success: res => {
        if (res.confirm) {
          // 调用后端API删除分类，显式携带type参数
          console.log('[CATEGORY]', currentType, 'deleting category');
          request({
            path: `/api/v1/category/${id}?type=${currentType}`,
            method: 'DELETE',
            needAuth: true
          })
          .then(res => {
            if (res.code === 0) {
              wx.showToast({
                title: '删除成功'
              });
              this.loadCategories();
            } else {
              throw new Error(res.msg || '删除分类失败');
            }
          })
          .catch(err => {
            console.error('删除分类失败：', err);
            wx.showToast({
              title: '删除失败，请重试',
              icon: 'none'
            });
          });
        }
      }
    });
  }
});