# 发光粒子圣诞树 🎄

一个约 20 秒的圣诞主题网页动画：粒子逐渐聚成圣诞树，随后出现极光和 `Merry Christmas` 祝福。支持暂停、重播、静音和点击底部进度条跳转。手机和电脑浏览器都可以打开。

## 在线体验

启用 GitHub Pages 后，在仓库的 **Settings → Pages** 查看实际访问地址。通常为 `https://你的用户名.github.io/christmas-eve-particles/`。

## 下载源码

点击本仓库右上方绿色 **Code → Download ZIP**，解压即可得到三个文件：

```text
index.html   网页结构和 Three.js 加载配置
style.css    页面样式及手机适配
main.js      粒子动画、时间轴和音效
```

也可以使用 Git：

```bash
git clone https://github.com/tinamyself/christmas-eve-particles.git
cd christmas-eve-particles
```

## 在电脑上运行

需要安装 Python 3。打开终端，进入解压后的文件夹，启动一个本地网页服务：

```bash
cd /你解压后的路径/christmas-eve-particles
python3 -m http.server 8080
```

然后在浏览器打开 <http://localhost:8080/>。结束时在终端按 `Control + C`。如果 8080 端口被占用，可以把命令中的 `8080` 改成 `8081`，并打开对应地址。

请通过本地服务访问，不要直接双击 `index.html`：页面使用 JavaScript 模块，直接以 `file://` 打开可能无法加载。

## 发布自己的网页

1. 登录 GitHub，创建一个 **Public** 仓库，上传本项目的四个文件（包括本 README）。
2. 打开仓库 **Settings → Pages**。
3. 在 **Build and deployment** 中将 **Source** 设为 **Deploy from a branch**，选择 `main` 分支和 `/ (root)`，点击 **Save**。
4. 等待 GitHub 完成发布，在同一页面查看访问链接。修改源码并上传新版本后，网页会重新发布。

GitHub 仓库链接用于查看和下载**源码**；GitHub Pages 链接用于直接体验**网页**。两者可分别分享给朋友。

## 依赖与说明

- Three.js `0.160.0` 从 jsDelivr 加载；首次打开需要能访问该 CDN，并且浏览器支持 WebGL。
- Google Fonts 用于字体效果，可用系统字体降级。
- 页面音效由 Web Audio 在浏览器内合成，不包含《Every Summertime》或其他录音；浏览器可能需要首次点击后才允许发声。
- 无需安装 npm 包，无需 API Key，也不需要摄像头权限。

这是供个人学习和创作参考的源码。若你修改后发布，请自行核对所增加图片、音乐等素材的使用授权。
