import './app.css';
import { capture, startCamera, stopCamera } from './camera.js';
import { PRODUCTS, cart, members } from './data.js';
import { findMember } from './face-math.js';
import { cartPreview, header, pages } from './pages.js';
import { classify, parseWeights, preprocess } from './shoe-model.js';

const main = document.querySelector('main');
const headerElement = document.querySelector('.site-header');
const $ = (selector) => main.querySelector(selector);
// Loaded on demand: the runtime and models are large, and most pages do not need them.
const face = () => import('./face.js');

function go(path) {
  history.pushState(null, '', path);
  render();
}

function render() {
  stopCamera();
  const path = location.pathname.replace(/(.)\/$/, '$1');
  const page = pages[path] ?? pages[404];
  const member = members.current;
  if ((page.member && !member) || (page.account && member.guest)) {
    history.replaceState(null, '', '/login');
    render();
    return;
  }
  document.title = `${page.title}｜Stride AI`;
  document.body.className = page.landing ? '' : 'app-page';
  headerElement.innerHTML = header(member);
  main.innerHTML = page.render(member);
  behaviours[path]?.(member);
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target) target.scrollIntoView();
  else scrollTo(0, 0);
}

function showError(message) {
  const box = $('[data-error]');
  if (!box) return;
  box.textContent = message;
  box.hidden = !message;
}

async function openFaceCamera(button, ready) {
  const status = $('[data-status]');
  try {
    if (!(await startCamera($('[data-video]'), 'user'))) return;
    status.textContent = ready;
    button.disabled = false;
  } catch (error) {
    status.textContent = '相機尚未就緒';
    showError(error.message);
  }
}

function loginPage() {
  const submit = $('[data-submit]');
  const status = $('[data-status]');
  $('[data-guest]').onclick = () => {
    members.login('guest');
    go('/index');
  };
  submit.onclick = async () => {
    showError('');
    if (!members.all().length) {
      showError('這個瀏覽器還沒有會員，請先建立帳號，或用訪客身分體驗。');
      return;
    }
    submit.disabled = true;
    status.textContent = '正在辨識…（第一次需要下載模型）';
    try {
      const embedding = await (await face()).embed(capture($('[data-video]')));
      if (!submit.isConnected) return;
      const match = embedding && findMember(embedding, members.all());
      if (match) {
        members.login(match.member.id);
        go('/index');
        return;
      }
      showError(embedding ? '沒有找到相符會員，請調整角度後重試，或先建立帳號。' : '沒有偵測到清楚的人臉，請靠近一點、光線亮一點再試。');
    } catch (error) {
      console.error(error);
      showError('辨識模型載入失敗，請檢查網路後再試。');
    }
    status.textContent = '請將臉部對準框線';
    submit.disabled = false;
  };
  openFaceCamera(submit, '請將臉部對準框線');
}

function registerPage() {
  const slots = [...main.querySelectorAll('[data-slot]')];
  const photos = [null, null, null];
  const shoot = $('[data-shoot]');
  const form = $('[data-form]');
  const label = () => {
    const next = photos.indexOf(null);
    shoot.textContent = next < 0 ? '重拍（從第 1 張開始）' : `拍下第 ${next + 1} 張（${['正面', '稍微轉左', '稍微轉右'][next]}）`;
  };
  const setPhoto = (index, canvas) => {
    photos[index] = canvas;
    slots[index].querySelector('img')?.remove();
    slots[index].classList.toggle('has-file', Boolean(canvas));
    if (canvas) slots[index].append(Object.assign(new Image(), { src: canvas.toDataURL('image/jpeg', 0.8), alt: '' }));
    label();
  };
  shoot.onclick = () => {
    if (!photos.includes(null)) photos.forEach((_, i) => setPhoto(i, null));
    setPhoto(photos.indexOf(null), capture($('[data-video]'), 4 / 3, 720));
  };
  slots.forEach((slot, index) => {
    slot.querySelector('input').onchange = async ({ target }) => {
      const [file] = target.files;
      target.value = '';
      if (!file) return;
      try {
        const image = await createImageBitmap(file);
        const scale = Math.min(1, 960 / Math.max(image.width, image.height));
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width * scale, height: image.height * scale });
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        setPhoto(index, canvas);
        showError('');
      } catch {
        showError('無法讀取這張圖片，請改用 JPG 或 PNG。');
      }
    };
  });
  form.onsubmit = async (event) => {
    event.preventDefault();
    showError('');
    const name = form.elements.name.value.trim();
    if (!name || photos.includes(null)) {
      showError(name ? '請準備三張照片。' : '請輸入姓名。');
      form.scrollIntoView();
      return;
    }
    const button = form.querySelector('[type=submit]');
    button.disabled = true;
    button.textContent = '正在建立臉部特徵…（第一次需要下載模型）';
    try {
      const { embed } = await face();
      const embeddings = [];
      for (const photo of photos) embeddings.push(await embed(photo));
      if (!form.isConnected) return;
      const missing = embeddings.indexOf(null);
      if (missing >= 0) {
        setPhoto(missing, null);
        throw Object.assign(new Error(`照片 ${missing + 1} 沒有偵測到清楚的人臉，請重拍。`), { friendly: true });
      }
      const member = { id: crypto.randomUUID(), name, photos: photos.map(thumbnail), embeddings };
      members.save(member);
      members.login(member.id);
      go('/index');
    } catch (error) {
      if (!error.friendly) console.error(error);
      showError(error.friendly ? error.message : '建立失敗，請檢查網路後再試。');
      form.scrollIntoView();
      button.disabled = false;
      button.textContent = '建立帳號 →';
    }
  };
  label();
  openFaceCamera(shoot, '請將臉部對準框線');
}

function thumbnail(source) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 240, height: Math.round((240 * source.height) / source.width) });
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.8);
}

let shoeWeights;
const loadShoes = () => (shoeWeights ??= fetch('/models/shoes.bin')
  .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`shoes.bin ${r.status}`)))).then(parseWeights)
  .catch((error) => {
    shoeWeights = undefined;
    throw error;
  }));

function shoppingPage() {
  const scan = $('[data-scan]');
  const result = $('[data-result]');
  const status = $('[data-status]');
  const sample = $('[data-sample]');
  const video = $('[data-video]');

  async function recognise(canvas) {
    result.textContent = '辨識中…';
    try {
      const weights = await loadShoes();
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      const scores = classify(weights, preprocess(pixels));
      const id = scores.indexOf(Math.max(...scores));
      const percent = Math.round(scores[id] * 100);
      if (percent < 70) {
        result.textContent = '不太確定是哪一雙，請讓鞋子填滿框線、背景單純一點再試。';
        return;
      }
      cart.add(id);
      result.textContent = `✓ ${PRODUCTS[id].name}（信心 ${percent}%），已加入清單`;
      const panel = $('[data-cart]');
      if (panel) panel.innerHTML = cartPreview();
    } catch (error) {
      console.error(error);
      result.textContent = '辨識失敗，請檢查網路後再試。';
    }
  }

  async function trySample(id) {
    sample.src = PRODUCTS[id].image;
    await sample.decode();
    sample.hidden = false;
    const canvas = Object.assign(document.createElement('canvas'), { width: sample.naturalWidth, height: sample.naturalHeight });
    canvas.getContext('2d').drawImage(sample, 0, 0);
    await recognise(canvas);
  }

  main.querySelectorAll('[data-try]').forEach((button) => {
    button.onclick = () => trySample(Number(button.dataset.try));
  });
  scan.onclick = () => {
    if (!sample.hidden) { // back from a sample photo to the live picture
      sample.hidden = true;
      result.textContent = '已切回鏡頭，請對準商品再按一次。';
      return;
    }
    recognise(capture(video, 3 / 4));
  };
  startCamera(video, 'environment').then((started) => {
    if (!started) return;
    status.textContent = '請保持商品靜止';
    scan.disabled = false;
  }, () => {
    status.textContent = '沒有鏡頭也可以用範例照片';
  });

  const wanted = Number(new URLSearchParams(location.search).get('sample') ?? NaN);
  if (PRODUCTS[wanted]) {
    history.replaceState(null, '', '/shopping'); // so a reload does not add it again
    trySample(wanted);
  }
}

const behaviours = {
  '/login': loginPage,
  '/register': registerPage,
  '/shopping': shoppingPage,
  '/shopping-cart': () => {
    const clear = $('[data-clear]');
    if (clear) clear.onclick = () => { cart.clear(); render(); };
  },
  '/checkout': () => {
    $('[data-pay]').onclick = () => { cart.clear(); go('/thanks'); };
  },
  '/profile': (member) => {
    $('[data-delete]').onclick = () => {
      if (!confirm('確定要刪除帳號和所有照片嗎？')) return;
      members.remove(member.id);
      go('/');
    };
  },
};

document.addEventListener('click', (event) => {
  const toggle = event.target.closest('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (toggle) {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    return;
  }
  if (event.target.closest('[data-logout]')) {
    members.logout();
    go('/');
    return;
  }
  const link = event.target.closest('a[href^="/"]');
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  go(link.getAttribute('href'));
});
addEventListener('popstate', render);
addEventListener('pagehide', stopCamera);
addEventListener('pageshow', (event) => { if (event.persisted) render(); });
addEventListener('scroll', () => headerElement.classList.toggle('is-sticky', scrollY > 120), { passive: true });
render();
