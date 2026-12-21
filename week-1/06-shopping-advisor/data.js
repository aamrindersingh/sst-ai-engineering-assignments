export const products = [
  { id: 1, name: 'Lenovo IdeaPad', category: 'laptop', price: 45000, stock: 8, ram: '8GB' },
  { id: 2, name: 'ASUS Vivobook', category: 'laptop', price: 55000, stock: 5, ram: '16GB' },
  { id: 3, name: 'MacBook Air', category: 'laptop', price: 90000, stock: 3, ram: '16GB' },
  { id: 4, name: 'Dell Inspiron', category: 'laptop', price: 60000, stock: 0, ram: '16GB' },
  { id: 5, name: 'Logitech Mouse', category: 'accessories', price: 1500, stock: 20 },
  { id: 6, name: 'Mechanical Keyboard', category: 'accessories', price: 3500, stock: 12 },
];

const norm = (text) => text.trim().toLowerCase();

export function ramInGB(product) {
  if (!product.ram) return null;
  const match = /(\d+)/.exec(product.ram);
  return match ? Number(match[1]) : null;
}

export function describe(product) {
  return {
    name: product.name,
    category: product.category,
    price: product.price,
    currency: 'INR',
    ram: product.ram ?? null,
    stock: product.stock,
    inStock: product.stock > 0,
  };
}

export function searchProduct(productName, list = products) {
  const wanted = norm(productName);
  const hits = list.filter((p) => norm(p.name).includes(wanted) || wanted.includes(norm(p.name)));
  if (hits.length === 0) return { found: false, message: `No product matches "${productName}".` };
  return { found: true, products: hits.map(describe) };
}

export function filterProducts({ category, maxPrice, minRamGB }, list = products) {
  const wanted = norm(category);
  const hits = list.filter((p) => {
    if (norm(p.category) !== wanted) return false;
    if (maxPrice !== undefined && p.price > maxPrice) return false;
    if (minRamGB !== undefined) {
      const ram = ramInGB(p);
      if (ram === null || ram < minRamGB) return false;
    }
    return true;
  });
  return { count: hits.length, products: hits.map(describe) };
}

export function checkStock(productName, list = products) {
  const result = searchProduct(productName, list);
  if (!result.found) return result;
  return {
    found: true,
    products: result.products.map((p) => ({ name: p.name, stock: p.stock, available: p.inStock })),
  };
}
