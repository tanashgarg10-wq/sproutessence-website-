"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { categoryLabels, products, type ProductCategory } from "@/lib/catalog";
import { ProductGrid } from "./ProductGrid";

type Filter = "all" | ProductCategory;

export function ShopCatalogue() {
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState("featured");
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const result = products.filter((product) => (filter === "all" || product.category === filter) && `${product.name} ${product.actualProduct} ${product.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
    return [...result].sort((a, b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : Number(b.featured) - Number(a.featured));
  }, [filter, query, sort]);

  const filters: { value: Filter; label: string }[] = [{ value: "all", label: "All" }, ...Object.entries(categoryLabels).map(([value, label]) => ({ value: value as ProductCategory, label }))];
  return (
    <section className="shop-catalogue shell">
      <div className="shop-tools"><div className="filter-pills" role="group" aria-label="Product categories">{filters.map((item) => <button key={item.value} className={filter === item.value ? "active" : ""} onClick={() => setFilter(item.value)}>{item.label}</button>)}</div><div className="shop-controls"><label className="search-field"><Search size={18} /><span className="sr-only">Search products</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the harvest" /></label><label className="sort-field"><SlidersHorizontal size={18} /><span className="sr-only">Sort products</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label></div></div>
      <div className="catalogue-count"><span>{filtered.length} products</span><span>Freshly grown · Thoughtfully packed</span></div>
      {filtered.length > 0 ? <ProductGrid products={filtered} /> : <div className="empty-state catalogue-empty"><h2>No fresh match yet.</h2><p>Try a different search or browse every category.</p><button className="button" onClick={() => { setQuery(""); setFilter("all"); }}>Reset filters</button></div>}
    </section>
  );
}
