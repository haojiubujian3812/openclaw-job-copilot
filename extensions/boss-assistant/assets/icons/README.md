# 插件图标说明

由于浏览器插件需要图标文件，请按以下步骤准备图标：

## 方式一：使用默认图标

1. 在 `assets/icons/` 目录下创建以下尺寸的 PNG 图标：
   - `icon16.png` (16x16)
   - `icon48.png` (48x48)
   - `icon128.png` (128x128)

2. 可以使用在线工具生成：
   - https://www.favicon-generator.org/
   - https://realfavicongenerator.net/

## 方式二：使用 Emoji 作为图标

如果暂时没有图标，可以：

1. 访问 https://favicon.io/emoji-favicons/
2. 搜索 "target" 或 "briefcase" 等 emoji
3. 下载生成的图标文件
4. 重命名为 icon16.png, icon48.png, icon128.png

## 方式三：临时禁用图标检查

在开发阶段，可以修改 `manifest.json`，移除 `icons` 和 `action.default_icon` 配置：

```json
{
  "manifest_version": 3,
  "name": "BOSS直聘智能助手",
  ...
  // 注释掉以下配置
  // "icons": { ... },
  // "action": { "default_icon": { ... } }
}
```

## 推荐图标

建议使用以下主题的图标：
- 🎯 靶心（表示精准投递）
- 💼 公文包（表示求职）
- 🚀 火箭（表示快速）
- 🤖 机器人（表示 AI 助手）
