import { DOCUMENT_CATALOG } from "../config.js";
export async function getSources(responseText) {
    const citationRegex = /\[(\d+)\]/g;
    const citationIds = new Set();
    let match;
    while ((match = citationRegex.exec(responseText)) !== null) {
        citationIds.add(Number(match[1]));
    }
    if (citationIds.size === 0)
        return [];
    const docMap = new Map(DOCUMENT_CATALOG.map(doc => [doc.paper_index, doc]));
    const sources = [];
    for (const id of citationIds) {
        const doc = docMap.get(id);
        if (!doc)
            continue;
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
//# sourceMappingURL=sources.js.map