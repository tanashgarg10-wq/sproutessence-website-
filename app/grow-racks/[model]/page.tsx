import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetails } from "@/components/ProductDetails";
import { products } from "@/lib/catalog";

export function generateStaticParams() { return [{ model: "2-tray" }, { model: "3-tray" }]; }
export async function generateMetadata({ params }: { params: Promise<{ model: string }> }): Promise<Metadata> { const model = (await params).model; const product = products.find((item) => item.rackSpecifications?.trayCapacity === Number(model.split("-")[0])); return product ? { title: product.name, description: product.shortDescription } : { title: "Grow rack not found" }; }
export default async function RackPage({ params }: { params: Promise<{ model: string }> }) { const model = (await params).model; const product = products.find((item) => item.category === "grow-rack" && item.rackSpecifications?.trayCapacity === Number(model.split("-")[0])); if (!product) notFound(); return <ProductDetails product={product} />; }
