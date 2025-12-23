## 问题分析

用户报告在重复创建相同名称和类型的分类时，接口返回 `{ code: 5000, msg: '服务器错误', data: null }`，而不是预期的 `{ code: 4002, msg: '分类名已存在', data: null }`。

## 原因排查

1. **代码逻辑分析**：
   - CategoryService.create() 方法中使用 try-catch 块捕获 Prisma 错误
   - 当遇到唯一约束冲突时，Prisma 应该抛出 `P2002` 错误
   - 代码中检查 `(error as { code?: string }).code === 'P2002'`，然后抛出 ConflictException
   - CategoryController.create() 方法捕获 ConflictException 并返回 4002 错误
   - 否则返回 5000 服务器错误

2. **可能的问题**：
   - Prisma 错误对象的结构与预期不符
   - 错误的 `code` 字段名称可能不是 `code`
   - 或者错误类型不是字符串 `'P2002'`

## 修复方案

修改 `CategoryService.create()` 方法中的错误处理逻辑，使用更可靠的方式检查唯一约束冲突：

1. **添加错误日志**：在 catch 块中记录完整的错误对象，便于调试
2. **修改错误检查逻辑**：使用更宽松的方式检查 P2002 错误
3. **确保错误类型正确**：确保 ConflictException 被正确抛出和捕获

## 修复文件

- `src/category/category.service.ts`：修改 create 方法的错误处理逻辑
- `src/category/category.controller.ts`：确保 ConflictException 被正确处理

## 预期结果

修复后，重复创建相同名称和类型的分类时，接口将返回正确的 `{ code: 4002, msg: '分类名已存在', data: null }` 错误。