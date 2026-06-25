export declare const OPENAI_API_KEY: string;
export declare const PINECONE_API_KEY: string;
export declare const INDEX_NAME = "pead-small";
export declare const RAW_DOCS_PATH = "./data/raw";
export declare const PROCESSED_TEXT_PATH = "./data/processed";
export declare const VECTOR_INDEX_PATH = "./vector_index";
export declare const DATA_DIR = "./local_store";
export declare const CHUNK_IDS_PATH: string;
export declare const DOC_MAP_PATH: string;
export declare const batch_size = 16;
export declare const CHUNK_SIZE = 512;
export declare const dimension = 1536;
export declare const CHUNK_OVERLAP = 50;
export declare const TOP_K = 10;
export declare const TOP_K_CHAT = 3;
export declare const DOC_CATALOG_PATH = "./data/document_catalog.json";
export declare type MetaData = {
    title: string;
    authors: string[];
    summary: string;
    paper_index: number;
    text: string;
    link: string;
    filename: string;
};
export interface ChunkData {
    id: string;
    text: string;
    title: string;
    authors: string[];
    summary: string;
    paper_index: number;
}
export declare type EmbeddedChunk = {
    id: string;
    embedding: number[];
    metadata: MetaData;
};
export interface Source {
    name: string;
    tag: string;
    excerpt: string;
    sourcelink?: string;
    chapter_name: string;
}
export declare type RetrievedDocument = {
    id: string;
    score: number;
    metadata: MetaData;
};
export declare const DOCUMENT_CATALOG: MetaData[];
//# sourceMappingURL=config.d.ts.map