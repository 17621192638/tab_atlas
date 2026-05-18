# Tab Atlas

一个本地 Chrome 标签管理扩展原型。加载后点击扩展图标，会打开类似截图的标签管理页，可以查看当前窗口打开的页面，并把页面拖拽到左侧收藏目录中分类保存。

## 使用

1. 打开 Chrome 的 `chrome://extensions/`
2. 开启右上角 `Developer mode`
3. 点击 `Load unpacked`
4. 选择这个目录：`/Users/bytedance/Documents/New project`
5. 点击工具栏里的 `Tab Atlas` 扩展图标

也可以直接打开 `dashboard.html` 预览界面；直接打开时会使用模拟标签数据，安装为扩展后才会读取真实 Chrome 标签页。

## 快捷键

扩展声明了以下默认快捷键：

- macOS: `Command+1`
- Windows/Linux: `Alt+1`

如果快捷键被 Chrome 或其它扩展占用，可以在 `chrome://extensions/shortcuts` 里手动改成你想要的组合。

## 配置迁移

页面右上角的 `Export` 会导出当前 Tab Atlas 的目录和收藏配置，`Import` 可以在另一台电脑导入。导入支持 Tab Atlas 的 `.json`，也支持 uTabManager 的 `.utab` 文件。扩展模式下也会优先使用 `chrome.storage.sync` 保存配置，Chrome 登录并开启同步时会随账号同步；如果同步空间不够，会保留在本机并提示用 JSON 文件迁移。
