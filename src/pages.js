import { PRODUCTS, cart } from './data.js';

export const escape = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (value) => `NT$ ${value}`;
const first = (name) => escape([...name][0] ?? '');

const productCard = (product, member) => `
  <article class="product-card">
    <div class="product-image-wrap"><img class="product-image" src="${product.image}" alt="${product.name}" loading="lazy"></div>
    <div class="product-info"><h3>${product.name}</h3><p class="product-price">${money(product.price)}</p></div>
    ${member ? `<a class="product-action" href="/shopping?sample=${product.id}" aria-label="辨識並選購 ${product.name}">辨識這雙</a>` : ''}
  </article>`;
const productGrid = (member) => `<div class="product-grid">${PRODUCTS.map((p) => productCard(p, member)).join('')}</div>`;

const steps = (active) => `<div class="progress-steps" aria-label="購物進度">${['辨識商品', '確認清單', '完成結帳'].map((label, i) => {
  const n = i + 1;
  return `${i ? '<b></b>' : ''}<span class="${n === active ? 'active' : ''}"><i>${'一二三'[i]}</i>${label}</span>`;
}).join('')}</div>`;

export const header = (member) => `
  <div class="shell header-inner">
    <a class="brand" href="${member ? '/index' : '/'}" aria-label="Stride AI 首頁"><span class="brand-mark" aria-hidden="true">S</span><span><strong>STRIDE</strong><small>無人鞋店</small></span></a>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-navigation" data-menu-toggle><span></span><span></span><span></span><span class="sr-only">開啟選單</span></button>
    <nav class="main-nav" id="main-navigation" aria-label="主要導覽" data-menu>
      ${member ? `
        <a href="/index">探索商品</a><a href="/shopping">開始辨識</a><a href="/shopping-cart">購物車</a>${member.guest ? '' : '<a href="/profile">我的帳戶</a>'}
        <div class="member-actions"><span class="member-chip"><span class="status-dot"></span>${escape(member.name)}</span><button class="text-button" type="button" data-logout>登出</button></div>`
      : `
        <a href="/#products">本期選品</a><a href="/#how-it-works">購物流程</a>
        <div class="guest-actions"><a class="nav-login" href="/login">會員登入</a><a class="button button-sm button-dark" href="/register">立即註冊</a></div>`}
    </nav>
  </div>`;

function home() {
  return `
<section class="hero">
  <div class="shell hero-grid">
    <div class="hero-copy reveal">
      
      <h1>走進店裡，<br>輕鬆帶走。</h1>
      <p class="lead">不用排隊，也不用掃碼。看一眼鏡頭登入，把鞋子放到鏡頭前，就能結帳。</p>
      <div class="hero-actions"><a class="button button-primary" href="/login">開始購物</a><a class="link-arrow" href="/#how-it-works">看看怎麼運作</a></div>
    </div>
    <div class="hero-visual reveal reveal-delay">
      ${[8, 2, 9].map((id) => `<img src="${PRODUCTS[id].image}" alt="${PRODUCTS[id].name}">`).join('')}
    </div>
  </div>
</section>
<section class="section-block" id="products"><div class="shell">
  <div class="section-heading reveal"><div><h2>本期精選鞋款</h2></div><p>十雙日常的鞋，鏡頭都認得。</p></div>
  ${productGrid(null)}
</div></section>
<section class="process-section" id="how-it-works"><div class="shell">
  <div class="section-heading reveal"><div><h2>三步完成購物</h2></div><p>辨識都在你的裝置上進行，影像不會上傳。</p></div>
  <div class="steps-grid">
    <article><span class="step-number">一</span><h3>刷臉登入</h3><p>站到鏡頭前，系統會在你的瀏覽器裡比對會員。</p></article>
    <article><span class="step-number">二</span><h3>展示商品</h3><p>將商品放入辨識區，AI 自動確認品項與價格。</p></article>
    <article><span class="step-number">三</span><h3>確認帶走</h3><p>檢查購物清單、完成付款，這樣就好了。</p></article>
  </div>
</div></section>
<section class="cta-section"><div class="shell cta-card reveal"><h2>換一種方式逛店</h2><a class="button button-primary" href="/register">建立帳號</a></div></section>`;
}

const camera = (label) => `
  <div class="camera-view"><video playsinline muted data-video aria-label="${label}"></video><div class="face-guide" aria-hidden="true"></div><p data-status>正在請求相機權限…</p></div>`;

function login() {
  return `
<section class="auth-section"><div class="shell auth-grid">
  <div class="auth-intro reveal"><h1>看向鏡頭，<br>就能登入。</h1><p class="lead">請保持臉部位於取景框中央，並確認環境光線充足。第一次使用需要下載約 25 MB 的辨識模型。</p><a class="back-link" href="/">返回首頁</a></div>
  <div class="camera-card reveal reveal-delay">
    <div class="alert" role="alert" data-error hidden></div>
        ${camera('即時臉部辨識畫面')}
    <div class="privacy-note"><p><strong>影像不會離開這台裝置</strong><br>這是展示網站，比對全程在瀏覽器進行，請勿當作正式的身分驗證。</p></div>
    <button class="button button-primary button-full" type="button" data-submit disabled>辨識並登入</button>
    <button class="button button-ghost guest-button" type="button" data-guest>不刷臉，用訪客身分體驗</button>
    <p class="form-switch">第一次使用？<a href="/register">建立會員帳號</a></p>
  </div>
</div></section>`;
}

function register() {
  return `
<section class="form-section"><div class="shell narrow-shell">
  <div class="form-heading reveal"><h1>建立帳號</h1><p class="lead">拍下或上傳三張清楚的臉部照片。資料只會存在這個瀏覽器，隨時可以刪除。</p></div>
  <form class="form-card reveal" data-form>
    <div class="alert" role="alert" data-error hidden></div>
    <div class="form-grid"><label class="full"><span>姓名</span><input type="text" name="name" maxlength="20" autocomplete="name" placeholder="請輸入姓名" required></label></div>
    <div class="upload-section">
      <div><h2>臉部辨識照片</h2><p>建議正面、左側與右側各一張，辨識會更準確。</p></div>
      <div class="enrol-camera">${camera('拍攝臉部照片')}</div>
      <button class="button button-full" type="button" data-shoot disabled>拍照</button>
      <div class="upload-grid">${[1, 2, 3].map((n) => `
        <label class="upload-box" data-slot><input type="file" accept="image/*"><strong>照片 ${n}</strong><small>拍照或上傳</small></label>`).join('')}
      </div>
    </div>
    <button class="button button-primary button-full" type="submit">建立帳號</button>
    <p class="form-switch">已經是會員？<a href="/login">使用臉部登入</a></p>
  </form>
</div></section>`;
}

function memberHome(member) {
  return `
<section class="member-hero"><div class="shell member-hero-grid">
  <div class="reveal"><h1>${escape(member.name)}，歡迎${member.guest ? '光臨' : '回來'}。</h1><p class="lead">打開鏡頭，或直接用範例照片，開始挑鞋。</p><a class="button button-primary" href="/shopping">開始辨識商品</a></div>
  <div class="system-panel reveal reveal-delay">
    <div class="system-stat"><span>人臉辨識</span><strong>YuNet 與 SFace，在瀏覽器執行</strong></div>
    <div class="system-stat"><span>鞋款辨識</span><strong>自行訓練的 CNN 模型</strong></div>
    <div class="system-stat"><span>結帳</span><strong>模擬流程，不會扣款</strong></div>
  </div>
</div></section>
<section class="section-block compact"><div class="shell"><div class="section-heading"><div><h2>今天想穿哪一雙？</h2></div><a class="link-arrow" href="/shopping">前往辨識</a></div>${productGrid(member)}</div></section>`;
}

export function cartPreview() {
  const { items, total } = cart;
  return `
    <div class="panel-title"><div>本次購物清單</div><span>${items.length} 件</span></div>
    <div class="cart-preview-body">${items.map((item) => `<div class="mini-cart-item"><strong>${item.name}</strong><b>${money(item.price)}</b></div>`).join('')
      || '<div class="empty-state"><h3>等待辨識商品</h3><p>成功辨識後，商品會自動加入這份清單。</p></div>'}</div>
    <div class="cart-preview-footer"><span>目前小計</span><strong>${money(total)}</strong></div>
    <a class="button button-full ${items.length ? '' : 'button-disabled'}" href="/shopping-cart">查看購物車</a>`;
}

function shopping() {
  return `
<section class="workspace-section"><div class="shell">
  <div class="workspace-heading"><div><h1>辨識你的商品</h1><p>將鞋款完整放進框線內，再按下辨識按鈕。模型只認得本店的 10 雙鞋。</p></div>${steps(1)}</div>
  <div class="workspace-grid">
    <div class="scanner-panel">
      <div class="panel-title"><div>鏡頭</div><small data-status>正在請求相機權限…</small></div>
      <div class="scanner-view"><video playsinline muted data-video aria-label="即時商品辨識畫面"></video><div class="product-guide"><img alt="" data-sample hidden></div></div>
      <button class="button button-primary button-full" type="button" data-scan disabled>辨識這件商品</button>
      <p class="scan-result" role="status" data-result></p>
      <div class="samples"><p>手邊沒有鞋子？點一張範例照片試試：</p><div class="sample-row">${PRODUCTS.map((p) => `<button type="button" data-try="${p.id}" aria-label="用範例照片 ${p.id + 1} 辨識"><img src="${p.image}" alt="" loading="lazy"></button>`).join('')}</div></div>
    </div>
    <aside class="cart-preview" data-cart>${cartPreview()}</aside>
  </div>
</div></section>`;
}

function shoppingCart() {
  const { items, total } = cart;
  return `
<section class="workspace-section"><div class="shell content-shell">
  <div class="workspace-heading"><div><h1>確認購物清單</h1><p>確認辨識商品與金額都正確，再前往結帳。</p></div>${steps(2)}</div>
  <div class="cart-layout">
    <div class="cart-list-card"><div class="panel-title"><div>已辨識商品</div><span>${items.length} 件</span></div>
      ${items.map((item) => `<article class="cart-row"><img src="${item.image}" alt=""><h2>${item.name}</h2><strong>${money(item.price)}</strong></article>`).join('')
        || '<div class="empty-state padded"><h3>購物車還是空的</h3><p>先到辨識頁加入一件喜歡的商品吧。</p><a class="button button-primary" href="/shopping">開始辨識</a></div>'}
    </div>
    <aside class="summary-card"><h2>訂單摘要</h2><dl><div><dt>商品數量</dt><dd>${items.length} 件</dd></div><div><dt>服務費</dt><dd>NT$ 0</dd></div><div class="summary-total"><dt>總計</dt><dd>${money(total)}</dd></div></dl>
      <a class="button button-primary button-full ${items.length ? '' : 'button-disabled'}" href="/checkout">前往結帳</a><a class="continue-link" href="/shopping">繼續辨識商品</a>${items.length ? '<button class="text-button" type="button" data-clear>清空購物車</button>' : ''}</aside>
  </div>
</div></section>`;
}

function checkout(member) {
  const { items, total } = cart;
  return `
<section class="workspace-section"><div class="shell content-shell">
  <div class="workspace-heading"><div><h1>確認付款</h1><p>這是模擬結帳，不會收集付款資料，也不會扣款。</p></div>${steps(3)}</div>
  <div class="checkout-grid">
    <div class="checkout-method"><div class="panel-title"><div>付款驗證</div><span>展示用</span></div>
      <div class="identity-card"><span class="identity-mark">${first(member.name)}</span><div><small>付款會員</small><strong>${escape(member.name)}</strong><p>${member.guest ? '訪客身分' : '已通過臉部比對'}</p></div></div>
      <div class="notice-box"><p><strong>模擬結帳流程</strong><br>按下確認後只會清空購物車，不會產生真的訂單。</p></div></div>
    <aside class="summary-card"><h2>本次訂單</h2><div class="checkout-items">${items.map((item) => `<div><span>${item.name}</span><strong>${money(item.price)}</strong></div>`).join('') || '<p>目前沒有商品。</p>'}</div><dl><div class="summary-total"><dt>應付總額</dt><dd>${money(total)}</dd></div></dl>
      <button class="button button-primary button-full" type="button" data-pay ${items.length ? '' : 'disabled'}>確認付款</button><a class="continue-link" href="/shopping-cart">返回購物車</a></aside>
  </div>
</div></section>`;
}

const thanks = () => `
<section class="workspace-section"><div class="shell content-shell"><div class="empty-state padded"><h1>模擬結帳完成</h1><p>在真正的無人商店裡，現在就可以直接帶走商品了。</p><a class="button button-primary" href="/index">回到商品頁</a></div></div></section>`;

function profile(member) {
  return `
<section class="workspace-section"><div class="shell profile-shell">
  <div class="profile-heading"><div><h1>我的帳戶</h1><p>這些資料只存在這個瀏覽器。</p></div></div>
  <div class="profile-grid">
    <aside class="profile-card"><div class="profile-avatar">${first(member.name)}</div><h2>${escape(member.name)}</h2><span class="verified-chip">臉部辨識已啟用</span></aside>
    <div class="details-card"><div class="face-photos"><div class="panel-title"><div>辨識照片</div><span>3 張</span></div><div class="face-photo-grid">${member.photos.map((photo, i) => `<figure><img src="${photo}" alt="辨識照片 ${i + 1}"><figcaption>照片 ${i + 1}</figcaption></figure>`).join('')}</div></div>
      <div class="form-actions"><button class="button button-ghost" type="button" data-delete>刪除帳號與所有照片</button></div></div>
  </div>
</div></section>`;
}

const notFound = () => '<section class="workspace-section"><div class="shell"><div class="empty-state padded"><h1>找不到這個頁面</h1><a class="button button-primary" href="/">回首頁</a></div></div></section>';

export const pages = {
  '/': { title: '走進店裡，輕鬆帶走', render: home, landing: true },
  '/login': { title: '臉部登入', render: login },
  '/register': { title: '建立帳號', render: register },
  '/index': { title: '探索商品', render: memberHome, member: true, landing: true },
  '/shopping': { title: '智慧辨識', render: shopping, member: true },
  '/shopping-cart': { title: '購物車', render: shoppingCart, member: true },
  '/checkout': { title: '結帳', render: checkout, member: true },
  '/thanks': { title: '完成', render: thanks, member: true },
  '/profile': { title: '我的帳戶', render: profile, member: true, account: true },
  404: { title: '找不到頁面', render: notFound },
};
