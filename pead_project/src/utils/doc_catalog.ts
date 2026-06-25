import fs from "fs";
import path from "path";
import { DOC_CATALOG_PATH, MetaData } from "../config.js";

export function loadCatalog(): MetaData[] {
  if (!fs.existsSync(DOC_CATALOG_PATH)) return [];
  return JSON.parse(fs.readFileSync(DOC_CATALOG_PATH, "utf8"));
}

export function saveCatalog(catalog: MetaData[]) {
  fs.writeFileSync(DOC_CATALOG_PATH, JSON.stringify(catalog, null, 2));
}