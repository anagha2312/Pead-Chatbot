import fs from "fs";
import { PDFParse } from "pdf-parse";
export async function loadPDF(path) {
    const buffer = fs.readFileSync(path);
    const parser = new PDFParse({ data: buffer });
    const data = await parser.getText();
    return data.text;
}
//# sourceMappingURL=pdfLoaders.js.map