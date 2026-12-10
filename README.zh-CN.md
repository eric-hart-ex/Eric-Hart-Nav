# Eric-Hart WorkSpace

Eric-Hart WorkSpace 现在是一个独立的静态个人书签网站，不再是 Chrome 浏览器插件，也不调用 Chrome API。

## 功能

- 支持从浏览器 HTML 书签导入多级文件夹
- 响应式书签卡片和网站图标
- 左侧栏目导航与本地搜索
- 兼容 GitHub Pages
- 不需要 Docker、数据库或后端服务器

## 更新书签

```bash
node tools/import-bookmarks.js path/to/bookmarks.html
```

工具会生成 `data/bookmarks.json` 和 `data/exclusions.json`。登录页、后台、订阅地址、本地地址及疑似凭据链接不会进入公开网站。

## 许可证

MIT License，详见 [LICENSE](./LICENSE)。
