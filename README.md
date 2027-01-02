# 星笺

[打开星笺](https://arctic2520.github.io/xingjian/) · [备用入口](https://xingjian-oracle-arc27.arcticlin24.chatgpt.site/) · [54 种方法与使用说明](./xingjian/README.md)

星笺把中西占算、牌典和手记放进同一个网页。可以每天抽一张牌，也可以用不同方法看同一个问题。内置解读与排盘直接在浏览器运行，无需注册或登录 ChatGPT。

> [!WARNING]
> **占前警示**　占以自省，切勿盲从。各人因果，各自承当。
>
> 此处仅供自占。抽牌、起卦、排盘与解读均由程序完成，无人代占。
>
> 依传统因果观，起念在己，取舍在己。所作之业、所受之果，不因问卜而转由他人承担。
>
> 切勿为求一个满意的答案而反复占问。遇事请以事实为据，慎思而行。

<img src="./xingjian/static/share.png" alt="星笺网页版首页二维码" width="152" height="152" />

手机可点击链接或识别二维码。无需登录，实际访问情况受所在网络和浏览器影响。

## 可以做什么

- 在「探索」里查找 54 种方式，按东方、西方、环球分类，也可以收藏常用项。
- 用 78 张塔罗和 25 种牌阵选牌，在「牌典」查阅五套牌组。
- 查看八字、紫微、星盘、六爻等盘面，或在「合参」里并排查看多种解读。
- 在「手记」中保存感受、搜索记录、导入或导出备份。可以在设置里关闭自动保存或减少动画。

## 隐私与存储

程序按浏览器和网站来源保存资料。不同浏览器和站点之间不会自动同步。换入口前可在原浏览器的「设置」导出，再到新入口导入。备份可能含提问和生辰，请自行妥善保管。

使用可选的外部 AI 追问时，会将选定的信息发送到自行配置的服务。请勿把令牌或手记备份提交到仓库。

## 本地开发

源码位于 [xingjian](./xingjian/)。建议使用 Node.js 24 和 pnpm 11。Windows 用户可在较短的英文路径中解压。

```sh
cd xingjian
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm check
pnpm test
pnpm build
pnpm preview
```

生产构建输出到 `xingjian/dist`。静态站点只需发布其中的内容。此仓库的 `gh-pages` 分支保存网页文件，`main` 保存源代码。若使用不同网址，请同步更新网页元数据、分享按钮和二维码。离线版、同网扫码版及盘面校验步骤见[构建说明](./xingjian/README.md#源码与构建)。

## 来源与许可

感谢 [命语](https://github.com/Brhiza/mingyu)、[Tarot MCP](https://github.com/fzlzjerry/tarot-mcp)、[玄机排盘](https://github.com/GaoRenYouShu/XuanJiPaiPan) 等项目。代码、数据、牌图与字体的归属、版本和原有许可见[第三方说明](./xingjian/static/notices.txt)、[许可文件](./xingjian/legal/)和[插画记录](./xingjian/素材来源与生成记录.md)。各部分沿用各自授权，仓库没有为全部内容统一授予新许可。

本项目仅供传统文化体验与个人反思。
