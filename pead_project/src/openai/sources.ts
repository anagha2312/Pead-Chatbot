import { Source } from "../config.js";
import { loadCatalog } from "../utils/doc_catalog.js";

export async function getSources(
    responseText: string,
){
    const citationRegex = /\[(\d+)\]/g;

    const citationIds = new Set<number>();
    let match: RegExpExecArray | null;

    while ((match = citationRegex.exec(responseText)) !== null) {
        citationIds.add(Number(match[1]));
    }

    if (citationIds.size === 0) return [];

    const doc_catalog = loadCatalog();

    const docMap = new Map(
        doc_catalog.map(doc => [doc.paper_index, doc])
    );

    const sources: Source[] = [];

    for (const id of citationIds) {
    const doc = docMap.get(id);
    if (!doc) continue;

    sources.push({
        name: doc.title,
        tag: doc.paper_index.toString(),
        excerpt: doc.summary,
        chapter_name: doc.title,
        sourcelink: doc.link
    });
  }
  return sources;

}