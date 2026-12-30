// Position in this list is the class number the shoe model outputs.
export const PRODUCTS = [
  ['Adidas Ultraboost', 1600], ['Air Jordan 1 High', 1500], ['Nike Air Max 270', 1200], ['S.Y.M 運動鞋', 900], ['White Whale 運動鞋', 1300],
  ['黑黃網布鞋', 2000], ['Arnor 慢跑鞋', 2500], ['Diadora 慢跑鞋', 1700], ['Nike Air Max 95', 1800], ['Nike Air Presto', 1500],
].map(([name, price], id) => ({ id, name, price, image: `/products/${id}.jpg` }));

// Everything lives in this browser; nothing is sent to a server.
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

/** { id, name, photos: dataURL[], embeddings: number[][] } */
export const members = {
  all: () => read('stride.members', []),
  get current() {
    const id = read('stride.current', null);
    return id === 'guest' ? { id, name: '訪客', guest: true } : members.all().find((m) => m.id === id) ?? null;
  },
  login: (id) => write('stride.current', id),
  logout() {
    localStorage.removeItem('stride.current');
    cart.clear();
  },
  save(member) {
    write('stride.members', [...members.all().filter((m) => m.id !== member.id), member]);
  },
  remove(id) {
    write('stride.members', members.all().filter((m) => m.id !== id));
    members.logout();
  },
};

export const cart = {
  get items() {
    return read('stride.cart', []).map((id) => PRODUCTS[id]).filter(Boolean);
  },
  get total() {
    return cart.items.reduce((sum, { price }) => sum + price, 0);
  },
  add: (id) => write('stride.cart', [...read('stride.cart', []), id]),
  clear: () => localStorage.removeItem('stride.cart'),
};
