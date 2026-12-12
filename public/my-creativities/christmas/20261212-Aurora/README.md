# 20261212-Aurora｜会发光的粒子圣诞树

这是我用 Gemini 辅助制作的圣诞粒子树网页。这个文件夹有完整源码，可以直接观看，也可以下载后改成自己的版本。

| 文件 | 用途 |
| --- | --- |
| `index.html` | 网页入口和结构 |
| `main.js` | 粒子动画和播放控制 |
| `style.css` | 样式及手机适配 |

## 在线观看

[点击打开圣诞树网页](https://tinamyself.github.io/christmas-eve-particles/public/my-creativities/christmas/20261212-Aurora/index.html)

把这个网页链接发给朋友，对方点击就能观看。GitHub 中的 `index.html` 页面只是代码预览。

## 下载源码并在本地运行

1. 打开[项目仓库](https://github.com/tinamyself/christmas-eve-particles)，选择 **Code → Download ZIP**，下载并解压。
2. 在终端进入解压后的仓库文件夹，运行：

```bash
cd public/my-creativities/christmas/20261212-Aurora
python3 -m http.server 8080
```

3. 在浏览器打开 [http://localhost:8080/](http://localhost:8080/)。结束时在终端按 **Control + C**。

如果还没进入仓库文件夹，先执行 `cd /你的解压位置/christmas-eve-particles`；解压后的文件夹名不同就改成实际名称。Mac 通常可用 `python3`，若没有此命令需安装 Python 3。不要直接双击本地 `index.html`，项目使用 JavaScript 模块，需要通过本地 HTTP 服务打开。Three.js 从 CDN 加载，首次运行需要网络及支持 WebGL 的浏览器。

## 用 Gemini 改成自己的动画

1. 下载源码后，复制 `index.html`、`main.js`、`style.css` 到一个新文件夹，保留原文件作备份。
2. 打开 [Gemini](https://gemini.google.com/)，上传这三个文件；如果无法上传代码文件，就分别复制文件内容粘贴给 Gemini。描述你想要的颜色、树形、文字、动画顺序和场景，并要求它在现有代码基础上修改，返回三个完整文件。
3. 把它生成的代码分别保存回同名文件，用上面的本地命令运行。效果不满意时，把问题或截图继续发给 Gemini 调整。

提示词示例（把方括号里的内容换成自己的想法）：

> 我有一个圣诞粒子树网页，附件是 index.html、main.js 和 style.css。请基于这三个文件修改成我的版本：画面希望是[颜色、树的样子、背景和文字]；动画顺序和节奏是[你的要求]。请保留手机和电脑适配，以及暂停、重播、静音功能。分别返回三个完整文件，检查文件引用路径和 JavaScript 错误，不要只给代码片段。

Gemini 生成的内容需要自己在本地检查；它不会自动修改 GitHub 上的文件。要分享自己的版本，请把修改后的文件发布到自己的仓库或网站。若添加音乐、图片等素材，请先确认使用授权。

## 页面操作

网页打开后自动播放。右上角可以暂停/继续、重播、静音/开启声音；底部进度条可跳转播放位置。浏览器可能要求先点击页面才允许声音播放。
