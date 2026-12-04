import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { adminApi, type AdminProduct } from '../../services/admin';
import { formatLKR } from '../../lib/format';
import { getErrorMessage } from '../../lib/errorMessage';

export default function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[] | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    adminApi
      .listProducts()
      .then(setProducts)
      .catch((e) => {
        toast.error(getErrorMessage(e));
        setProducts([]);
      });
  }, []);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!products) return [];
    if (!term) return products;
    return products.filter((p) => `${p.name} ${p.subtitle} ${p.slug} ${p.category?.name ?? ''}`.toLowerCase().includes(term));
  }, [products, q]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <input className="input max-w-sm" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        <Link to="/admin/products/new" className="btn btn-red">New product</Link>
      </div>

      {products === null ? (
        <p className="label text-neutral-400 mt-10">Loading products...</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-neutral-500 mt-10">No products found.</p>
      ) : (
        <div className="mt-6 border border-neutral-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-mist text-left">
              <tr>
                <th className="label !text-[0.62rem] px-4 py-3">Product</th>
                <th className="label !text-[0.62rem] px-4 py-3">Category</th>
                <th className="label !text-[0.62rem] px-4 py-3 text-right">Price</th>
                <th className="label !text-[0.62rem] px-4 py-3 text-right">Stock</th>
                <th className="label !text-[0.62rem] px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const images = [...(p.images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
                const variants = p.variants ?? [];
                const stock = variants.reduce((n, v) => n + v.stock, 0);
                const incomplete = images.length === 0 || variants.length === 0;
                return (
                  <tr key={p.id} className="border-t border-neutral-200 hover:bg-mist/50">
                    <td className="px-4 py-3">
                      <Link to={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        {images[0] ? (
                          <img src={images[0].url} alt="" className="w-12 aspect-[4/5] object-cover bg-mist" />
                        ) : (
                          <span className="w-12 aspect-[4/5] bg-mist block" />
                        )}
                        <span>
                          <span className="font-semibold block">{p.name}</span>
                          <span className="text-xs text-neutral-500">{p.subtitle || p.slug}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-neutral-600">{p.category?.name ?? 'None'}</td>
                    <td className="px-4 py-3 text-right font-semibold">{formatLKR(Number(p.price))}</td>
                    <td className={`px-4 py-3 text-right ${stock === 0 ? 'text-prime font-semibold' : ''}`}>
                      {stock}
                      <span className="text-xs text-neutral-400 block">{variants.length} sizes</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`label !text-[0.6rem] px-2.5 py-1 ${p.is_active ? 'bg-ink text-white' : 'bg-neutral-200 text-neutral-600'}`}>
                        {p.is_active ? 'Live' : 'Hidden'}
                      </span>
                      {incomplete && <span className="block text-[11px] text-prime mt-1">Needs images and sizes</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/admin/products/${p.id}`} className="label underline underline-offset-4">Edit</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
