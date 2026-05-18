# Tab Atlas

一个本地 Chrome 标签管理扩展原型。加载后点击扩展图标，会打开 Tab Atlas 工作台，可以查看所有 Chrome 窗口中当前打开的页面，并把页面拖拽到左侧收藏目录中分类保存。

## 使用

1. 打开 Chrome 的 `chrome://extensions/`
2. 开启右上角 `Developer mode`
3. 点击 `Load unpacked`
4. 选择这个目录：`/Users/bytedance/Documents/New project`
5. 点击工具栏里的 `Tab Atlas` 扩展图标

也可以直接打开 `dashboard.html` 预览界面；直接打开时会使用模拟标签数据，安装为扩展后才会读取真实 Chrome 标签页。

## 当前能力

- 查看所有 Chrome 窗口中当前打开的标签页
- 双击打开标签条目，快速切回对应 Chrome 窗口和标签页
- 将打开的标签拖拽到左侧目录，保存为分类收藏
- 新增目录，并通过目录右侧的 `×` 删除目录
- 删除已保存页面；对当前打开的页面使用 `×` 可以关闭对应 Chrome 标签
- 使用搜索框同时筛选当前打开页面和当前目录下的收藏结果
- 页面固定在当前视口内，打开页面和收藏结果在各自面板内滚动

## 快捷键

扩展声明了以下默认快捷键：

- macOS: `Command+1`
- Windows/Linux: `Alt+1`

如果快捷键被 Chrome 或其它扩展占用，可以在 `chrome://extensions/shortcuts` 里手动改成你想要的组合。

## 配置迁移

页面右上角的 `Export` 会导出当前 Tab Atlas 的目录和收藏配置，不会导出当前浏览器正在打开的临时标签页。`Import` 可以在另一台电脑导入。

导入支持：

- Tab Atlas 导出的 `.json`
- uTabManager 导出的 `.utab`

导入 `.utab` 时，uTabManager 的分组会转换成 Tab Atlas 目录，分组里的页面会转换成收藏项，`favorites` 会额外导入到 `Favorites` 目录。超长 base64 图标会被忽略，避免 Chrome 同步存储被撑满。

扩展模式下会优先使用 `chrome.storage.sync` 保存配置，Chrome 登录并开启同步时会随账号同步；如果同步空间不够，会保留在本机并提示用 JSON 文件迁移。
