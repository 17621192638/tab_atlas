# Tab Atlas

## 🎬 背景故事

一个简洁高效的 Chrome 标签管理扩展。加载后点击扩展图标，会打开 Tab Atlas 工作台，可以查看所有 Chrome 窗口中当前打开的页面，并把页面拖拽到左侧收藏目录中分类保存。

***

原来用的 **uTabManager\[chrome://extensions/?id=mglmebhlnemgmfcielcfkpfigpagfgif] ，作者跑路了emmm**！我长期保存的大量标签全丢了😭 我把原插件UI丢给了 Trae，不到1小时，Trae直接根据UI复原了插件，还升级了超多新能力！真的太牛逼了！支持导入原有的uTabManager.utab格式文件加载历史标签

<br />

# 🚀 快速开始

1. 打开 Chrome 的 `chrome://extensions/`
2. 开启右上角 `Developer mode`
3. 点击 `Load unpacked`
4. 选择项目目录
5. 点击工具栏里的 `Tab Atlas` 扩展图标

也可以直接打开 `dashboard.html` 预览界面；直接打开时会使用模拟标签数据，安装为扩展后才会读取真实 Chrome 标签页。

<br />

## 📸 Demo

### List 视图

![Tab Atlas Demo - List View](screenshots/demo.png)

### Map 视图

![Tab Atlas Demo - Map View](screenshots/map-view.png)

Map 视图支持鼠标悬停查看网页详情！

<br />

## ✨ 核心功能

- **查看标签**：查看所有 Chrome 窗口中当前打开的标签页
- **快速切换**：双击打开标签条目，快速切回对应 Chrome 窗口和标签页
- **分类收藏**：将打开的标签拖拽到左侧目录，保存为分类收藏
- **目录管理**：新增目录，并通过目录右侧的 `×` 删除目录
- **标签操作**：删除已保存页面；对当前打开的页面使用 `×` 可以关闭对应 Chrome 标签
- **标签重命名**：点击收藏标签旁的 `✎` 按钮可以重命名收藏的标签，按 Enter 保存，Esc 取消
- **搜索功能**：使用搜索框同时筛选当前打开页面和当前目录下的收藏结果
- **固定布局**：页面固定在当前视口内，打开页面和收藏结果在各自面板内滚动
- **完美居中**：所有标签卡片元素（图标、文字、关闭按钮）完美居中对齐

## 🎯 进阶体验

- **`List`** **/** **`Map`** **双视图**：列表适合快速处理，地图视图会把目录呈现为可拖拽投放的标签地图
- **Map 视图悬停提示**：鼠标悬停在地图视图的彩色圆点上，会显示网页的标题和 URL
- **目录仪表盘**：左侧目录显示收藏数量和主要域名色点，帮助快速判断目录内容
- **`Command K`** **命令面板**：搜索页面、目录和常用操作
- **标签排序**：支持按窗口、域名、最近顺序、标题排序查看
- **拖拽微交互**：拖动标签时，地图视图支持拖拽保存
- **Atlas 视觉语言**：地图视图使用网格、坐标感色点和目录色带，让分类结构更像一张工作地图

## ⌨️ 快捷键

扩展声明了以下默认快捷键：

- macOS: `Command+1`
- Windows/Linux: `Alt+1`

如果快捷键被 Chrome 或其它扩展占用，可以在 `chrome://extensions/shortcuts` 里手动改成你想要的组合。

工作台内还支持 `Command+K` / `Ctrl+K` 打开命令面板。

## 📦 配置迁移

页面右上角的 `Export` 会导出当前 Tab Atlas 的目录和收藏配置，不会导出当前浏览器正在打开的临时标签页。`Import` 可以在另一台电脑导入。

导入支持：

- Tab Atlas 导出的 `.json`
- uTabManager 导出的 `.utab`

导入 `.utab` 时，uTabManager 的分组会转换成 Tab Atlas 目录，分组里的页面会转换成收藏项，`favorites` 会额外导入到 `Favorites` 目录。超长 base64 图标会被忽略，避免 Chrome 同步存储被撑满。

扩展模式下会优先使用 `chrome.storage.sync` 保存配置，Chrome 登录并开启同步时会随账号同步；如果同步空间不够，会保留在本机并提示用 JSON 文件迁移。

## 🛠️ 项目结构

```
Tab Atlas/
├── manifest.json         # 扩展配置文件
├── background.js         # 后台脚本
├── dashboard.html        # 工作台界面
├── dashboard.js          # 核心逻辑
├── styles.css            # 样式文件
└── README.md             # 说明文档
```

## 🤝 开源贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License
