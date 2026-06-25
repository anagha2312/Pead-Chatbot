import fs from "fs";
import { DOC_CATALOG_PATH } from "../config.js";
export function loadCatalog() {
    if (!fs.existsSync(DOC_CATALOG_PATH))
        return [];
    return JSON.parse(fs.readFileSync(DOC_CATALOG_PATH, "utf8"));
}
export function saveCatalog(catalog) {
    fs.writeFileSync(DOC_CATALOG_PATH, JSON.stringify(catalog, null, 2));
}
//# sourceMappingURL=doc_catalog.js.map