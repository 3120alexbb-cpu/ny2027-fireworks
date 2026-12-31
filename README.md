# 2027 跨年烟花信 (`ny2027-fireworks`)

一封纯前端、零服务器、适配手机/微信打开的 2027 跨年专属烟花信。

## 快速给不同好朋友换名字（10 秒操作卡）

1. **直接在页面定制（推荐）**：打开部署好的链接 → 点底部 `🎁 定制 / 回赠` → 输入朋友名字、你的署名、专属祝福并选择配色 → 点 `复制链接` 直接发微信。
2. **手改链接参数**：
   - `?to=小鹿&from=阿泽&msg=2027平安顺遂&theme=gold`
   - 极简短链：`#小鹿`
   - 提前试放最后 10 秒倒计时烟花：`?demo=10`（或直接点页面右上角 `10s` 按钮）
3. **支持配色**：`gold`（星夜鎏金）、`crimson`（绯红灯火）、`aurora`（极光幻梦）。

## 本地校验（土豆姐方法硬门禁）

```powershell
node --check src/config.js src/audio.js src/fireworks.js src/app.js
node --test tests/verify.mjs
```
