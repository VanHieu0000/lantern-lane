# 部署说明 / Deploy guide

## 1. 这个版本 / This version
静态网站，不需要编译。所有数据保存在访客自己的浏览器里，适合看效果和确认流程，不能直接用来运营。
A static site with no build step. All data stays in each visitor's browser. It is for reviewing the design and flow, not for running a live service.

```
npx serve .          # 本地 / local
```
上线：把整个文件夹放到任意静态空间（Nginx、GitHub Pages、CDN），开启 HTTPS。
To publish: copy the folder to any static host and turn on HTTPS.

## 2. 页面 / Pages
| 文件 / File | 内容 / What it is |
|---|---|
| index.html | 首页，3D 街道 / Home, 3D street |
| lobby.html | 游戏大厅 / Game lobby |
| play.html?g=g1 | 游戏 / Game |
| wallet.html | 充值 / Top-up |
| account.html | 注册、登录、账户 / Register, login, account |
| admin.html | 管理后台 / Admin panel |

## 3. 正式版需要接上 / Needed for the live version
- 服务器和数据库：Node.js + PostgreSQL。`js/store.js` 里的函数换成 API 请求。
  Server and database. Replace the functions in `js/store.js` with API calls.
- 登录：服务器发验证码或校验密码，会话放在 HttpOnly Cookie。
  Login: the server checks codes or passwords and keeps the session in an HttpOnly cookie.
- 游戏结果和余额必须由服务器计算，不能相信浏览器。
  Game results and balances must be decided on the server, never in the browser.
- 后台需要员工登录、权限检查和二次验证。
  Admin needs staff login, role checks and two-step login.
- 支付渠道和游戏供应商 API。
  Payment channel and game provider APIs.
- 如果涉及真钱，必须先有当地有效牌照。
  Anything with real money needs a valid local licence first.
