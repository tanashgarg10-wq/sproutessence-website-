import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetails } from "@/components/ProductDetails";
import { getProduct, products } from "@/lib/catalog";

export function generateStaticParams() { return products.filter((product) => product.category === "fresh").map((product) => ({ slug: product.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const product = getProduct((await params).slug); return product ? { title: product.name, description: product.shortDescription } : { title: "Product not found" }; }
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) { const product = getProduct((await params).slug); if (!product || product.category !== "fresh") notFound(); return <ProductDetails product={product} />; }
