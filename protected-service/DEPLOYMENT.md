# 国内上线与部署

当前只有本机可运行版本，没有新建正式公开域名。不要把 localhost 地址发给顾客。
用户目前没有域名：下一步需准备自己的域名；如使用中国大陆节点，自定义域名还需满足平台备案要求。域名可能需要付费；本次没有购买、充值或开通付费套餐。
官方条件：https://pages.edgeone.ai/zh/document/domain-overview

## EdgeOne Makers / Pages：直接上传
本机已准备好 `固定密码版-EdgeOne部署包.zip`。这不是只有HTML的静态包，它包含服务器函数。
1. 在对应账号的控制台创建“直接上传”项目。免费配额与可用区域以控制台为准。
2. 为国内正式访问选择大陆可用区，并准备可绑定的备案域名；没有条件时可先做临时预览，但不能作为稳定发货链接。
3. 上传部署包。根目录是无目录首页 index.html、package.json 和 cloud-functions/。不要再套目录。
4. 在服务端环境变量中设置 SESSION_SECRET 与 QUIZ_PASSWORDS_JSON，值来自商家本机 `.env.local`。配置 JSON 时去掉外层单引号，仅填JSON本身。不要把这些值写入前端或GitHub。
5. 等待部署成功。在域名管理绑定域名，按平台给出的实际DNS记录配置解析和HTTPS。
6. 验收 `/t/luoxiaohei/`：未登录应只看到密码框；登录后才有题库；错密码失败；退出再访问重新要求密码。
7. 检查 `/cloud-functions/_lib/catalog.generated.js`、`/.env.local`、`/content/luoxiaohei.html` 不能直接读取，并确认受保护响应 Cache-Control 为 no-store，CDN不得强制缓存。
8. 正式环境给 `/t/*/login` 配置平台请求限流。本机实例内限流不能替代多实例的统一限流。
9. 关闭VPN，用国内宽带、手机移动数据及未登录商家账号的另一台设备验收。通过后才发货。

本次尚未验证实际EdgeOne部署、函数冷启动时间、平台缓存行为和域名可达性。部署失败时先保留后台默认拒绝，不应改为前端密码替代。

## 私有Git仓库部署
后续测试多时，可使用私有仓库保存题库，再连接EdgeOne自动构建。当前公开仓库只保存不含秘密和题库的框架，直接从公开分支构建会因缺少私有内容而明确失败。不要为了通过构建把收费题库提交到公开仓库。
在平台使用的项目根目录设置为 protected-service，构建命令 npm run build，静态输出目录 dist。平台须支持 cloud-functions。题库通过私有内容源在构建前放入 content/。

## 普通国内服务器
可以运行 Node 服务，再由 HTTPS 反向代理接入。配置 PUBLIC_ORIGIN=https://你的正式域名，HOST=127.0.0.1，PORT=8787。反向代理后不要把此端口直接暴露给公网。不能只把整个项目目录作为静态站点发布；只有 server.js / cloud-functions 授权入口可以交付测试HTML。

## 发货和原体验页
该后台不会自动替换目前的 GitHub Pages 体验站。原来的罗小黑HTML已公开，不是保密题库。若以后要调整公开体验页、关闭原入口或迁移仓库可见性，需要单独处理；删除最新文件也无法追回他人下载的副本。
固定密码能够阻止不知道密码的直接访问，但不能阻止买家分享密码、保存网页或截图。

官方文档：
- https://pages.edgeone.ai/zh/document/node-functions
- https://pages.edgeone.ai/zh/document/direct-upload
- https://pages.edgeone.ai/zh/document/edgeone-json
- https://pages.edgeone.ai/zh/document/domain-overview
