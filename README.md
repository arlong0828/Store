# Stride AI 無人商店（展示版）

原本 Django 版的 Store 改寫成純靜態網站，人臉與鞋款辨識都在訪客的瀏覽器裡執行，影像不會上傳。

- `npm run dev`：本機執行
- `npm test`：測試
- `npm run build`：產生 `dist/`，用 `npx wrangler deploy` 部署

會員、照片和購物車存在瀏覽器的 localStorage，清除瀏覽資料就會消失。結帳是模擬的。刷臉登入只供展示，拿照片就能騙過，不能當正式的身分驗證。

`public/models/shoes.bin` 是原本 `shoes_CNN_Model_0.84.h5` 的權重，由 `src/shoe-model.js` 執行。人臉模型來自 [OpenCV Zoo](https://github.com/opencv/opencv_zoo)（YuNet、SFace int8）。
