import { PageHero } from "./PageHero";

export type PolicySection = { title: string; paragraphs: string[]; bullets?: string[] };
export function PolicyPage({ title, description, sections }: { title: string; description: string; sections: PolicySection[] }) {
  return <main><PageHero eyebrow="SproutEssence policy" title={title} description={description} compact /><section className="section"><article className="shell policy-content"><div className="editable-notice"><strong>Editable policy draft</strong><p>This policy is a clear working draft for private review and must be finalized by SproutEssence before public launch.</p></div>{sections.map((section) => <section key={section.title}><h2>{section.title}</h2>{section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}{section.bullets && <ul>{section.bullets.map((item) => <li key={item}>{item}</li>)}</ul>}</section>)}</article></section></main>;
}
