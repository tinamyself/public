# 20261212-Aurora｜会发光的粒子圣诞树

这是一个可在浏览器中播放的圣诞粒子树网页。源文件都放在本文件夹：

| 文件 | 用途 |
| --- | --- |
| `index.html` | 网页入口与页面结构 |
| `main.js` | 粒子动画与播放控制 |
| `style.css` | 页面样式与手机适配 |

## 直接在线打开

**[点击观看圣诞树网页](https://tinamyself.github.io/christmas-eve-particles/public/my-creativities/christmas/20261212-Aurora/index.html)**

上面是 GitHub Pages 发布后的网页地址，复制它发给朋友，对方点击即可观看，无需安装软件。GitHub 中的 `index.html` 文件页面是代码预览，不能直接播放；请使用上面的网页链接。

## 下载代码并在本地运行

1. 打开 [项目仓库](https://github.com/tinamyself/christmas-eve-particles)，点击绿色 **Code → Download ZIP**，下载并解压。也可以用 `git clone` 获取仓库。
2. 打开终端，进入解压后的仓库文件夹，然后运行：

```bash
cd public/my-creativities/christmas/20261212-Aurora
python3 -m http.server 8080
```

3. 在浏览器打开 **http://localhost:8080/**，即可观看本地版本。终端保持运行；结束时在终端按 **Control + C**。

如果还没有进入仓库文件夹，可以先执行 `cd /你的解压位置/christmas-eve-particles`，再执行上面的两行。`cd` 的目标必须是包含本项目 `index.html`、`main.js` 和 `style.css` 的 `20261212-Aurora` 文件夹。Mac 通常可用 `python3`；如果提示找不到命令，需要先安装 Python 3。

不要直接双击本地的 `index.html`：此项目使用 JavaScript 模块，请通过本地 HTTP 服务打开。Three.js 从 CDN 加载，首次运行需要网络和支持 WebGL 的浏览器。

## 页面操作

网页打开后会自动播放。右上角可以**暂停/继续**、**重播**和**静音/开启声音**；底部进度条可用于跳转播放位置。浏览器可能要求先点击页面才允许播放声音。
