# 目标详情页WXML语法错误修复计划

## 问题分析

目标详情页 `./pages/target/detail/detail.wxml` 第24行出现编译错误：
```
<text class="target-category">{{categories.find(c => c._id === target.category)?.name || '未分类'}}</text>
```

**错误原因**：WXML不支持JavaScript的`find()`方法和可选链操作符`?.`

## 修复方案

### 1. 修改JS文件 (`pages/target/detail/detail.js`)

- 添加`getCategoryName()`方法，用于根据分类ID获取分类名称
- 在`data`中添加`targetCategoryName`状态变量
- 在加载目标数据时调用`getCategoryName()`计算分类名称
- 确保在加载分类后更新分类名称

### 2. 修改WXML文件 (`pages/target/detail/detail.wxml`)

- 将第24行的复杂表达式替换为直接使用`targetCategoryName`变量

## 具体步骤

### 步骤1：修改JS文件
1. 在`data`中添加`targetCategoryName`变量，初始值为'未分类'
2. 添加`getCategoryName(categoryId)`方法
3. 修改`loadTargetDetail()`方法，在加载目标数据后计算分类名称
4. 修改`loadCategories()`方法，在加载分类后更新分类名称

### 步骤2：修改WXML文件
1. 将第24行的复杂表达式替换为`{{targetCategoryName}}`

## 预期效果

修复后，目标详情页将能够正常编译和显示，分类名称将通过JS预处理后直接在WXML中引用，避免了不支持的JavaScript表达式。

## 修复代码示例

### JS文件修改
```javascript
data: {
  // ... 其他数据
  targetCategoryName: '未分类' // 添加分类名称变量
},

// 添加获取分类名称方法
getCategoryName(categoryId) {
  if (!categoryId || !this.data.categories) return '未分类';
  for (let i = 0; i < this.data.categories.length; i++) {
    if (this.data.categories[i]._id === categoryId) {
      return this.data.categories[i].name;
    }
  }
  return '未分类';
}
```

### WXML文件修改
```html
<text class="target-category">{{targetCategoryName}}</text>
```

## 注意事项

- 确保在加载目标数据前已加载分类数据
- 确保分类名称在分类数据更新时同步更新
- 保持代码的可维护性和可读性