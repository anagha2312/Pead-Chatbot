import fs from "fs";
import { PDFParse } from "pdf-parse";


export async function loadPDF(path: string): Promise<string> {
  const buffer = fs.readFileSync(path);
  const parser = new PDFParse({ data: buffer });
  const data = await parser.getText();
  return data.text;
}