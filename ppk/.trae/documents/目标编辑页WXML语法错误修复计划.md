# 目标编辑页WXML语法错误修复计划

## 问题分析

目标编辑页 `./pages/target/edit/edit.wxml` 存在多个WXML语法错误：

1. 第54行：`value="{{categories.findIndex(c => c._id === category)}}"` - 不支持`findIndex()`方法
2. 第58行：`{{category ? categories.find(c => c._id === category).name : '选择分类'}}` - 不支持`find()`方法
3. 第95-141行：`{{weekdays.includes(0) ? 'selected' : ''}}` - 不支持`includes()`方法

## 修复方案

### 1. 修改JS文件 (`pages/target/edit/edit.js`)

- 添加`categoryIndex`状态变量，用于存储分类选择器的索引
- 添加`selectedCategoryName`状态变量，用于存储选中的分类名称
- 修改`loadCategories()`方法，在加载分类时计算索引和名称
- 修改`onCategoryChange()`方法，更新索引和名称
- 添加`isWeekdaySelected(day)`方法，用于检查某一天是否被选中

### 2. 修改WXML文件 (`pages/target/edit/edit.wxml`)

- 将第54行的`findIndex()`替换为`categoryIndex`变量
- 将第58行的`find()`替换为`selectedCategoryName`变量
- 将第95-141行的`includes()`替换为调用`isWeekdaySelected()`方法

## 具体步骤

### 步骤1：修改JS文件
1. 在`data`中添加`categoryIndex`和`selectedCategoryName`变量
2. 修改`loadCategories()`方法，计算分类索引和名称
3. 修改`onCategoryChange()`方法，更新索引和名称
4. 添加`isWeekdaySelected()`方法

### 步骤2：修改WXML文件
1. 将第54行的`findIndex()`替换为`categoryIndex`
2. 将第58行的`find()`替换为`selectedCategoryName`
3. 将第95-141行的`includes()`替换为`isWeekdaySelected(day)`

## 预期效果

修复后，目标编辑页将能够正常编译和运行，所有WXML表达式都将使用支持的语法。