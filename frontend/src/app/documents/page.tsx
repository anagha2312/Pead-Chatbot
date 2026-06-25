"use client";

import { useEffect, useState } from "react";

interface Metadata {
    paper_index: number;
    title: string;
    authors: string[];
    summary: string;
    link: string;
}

export default function DocumentsPage() {
  const [docs, setDocs] = useState<Metadata[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [deletePaperIndex, setDeletePaperIndex] = useState("");
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [summary, setSummary] = useState("");
  const [link, setLink] = useState("");

  useEffect(() => {
    fetchDocs();
  }, []);

  async function fetchDocs() {
    try {
      setLoading(true);
      const res = await fetch("/api/documents");
      const data = await res.json();
      setDocs(data);
    } catch (error) {
      console.error("Error fetching documents:", error);
    } finally {
      setLoading(false);
    }
  }

  async function uploadDoc() {
    if (!file || !link.trim()) {
      alert("Please select a file and provide a document link!");
      return;
    }

    try {
      const form = new FormData();
      form.append("pdf", file);
      form.append("title", title.trim() || file.name);
      form.append("authors", JSON.stringify(authors.split(",").map(a => a.trim()).filter(a => a)));
      form.append("summary", summary.trim());
      form.append("link", link.trim());

      await fetch("/api/documents", {
        method: "POST",
        body: form,
      });

      setFile(null);
      setTitle("");
      setAuthors("");
      setSummary("");
      setLink("");
      await fetchDocs();
    } catch (error) {
      console.error("Error uploading document:", error);
    }
  }

  async function deleteDocByIndex() {
    if (!deletePaperIndex.trim()) return;

    const paperIndex = parseInt(deletePaperIndex);
    if (isNaN(paperIndex)) {
      alert("Please enter a valid paper index!");
      return;
    }

    const doc = docs.find(d => d.paper_index === paperIndex);
    if (!doc) {
      alert("Document not found!");
      return;
    }

    try {
      await fetch(`/api/documents/${paperIndex}`, {
        method: "DELETE",
      });
      setDeletePaperIndex("");
      await fetchDocs();
    } catch (error) {
      console.error("Error deleting document:", error);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">📚 Document Manager</h1>
          <p className="text-gray-600">Manage your PEAD research documents</p>
        </div>

        {/* Upload Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Upload New Document</h2>
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="file-upload" className="block text-sm font-medium text-gray-700 mb-2">
                Select PDF File *
              </label>
              <input
                id="file-upload"
                type="file"
                accept="application/pdf"
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
              {file && <p className="mt-2 text-sm text-gray-600">Selected: {file.name}</p>}
            </div>

            <div>
              <label htmlFor="title-input" className="block text-sm font-medium text-gray-700 mb-2">
                Document Title (optional, defaults to filename)
              </label>
              <input
                id="title-input"
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Enter document title"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-gray-900"
              />
            </div>

            <div>
              <label htmlFor="link-input" className="block text-sm font-medium text-gray-700 mb-2">
                Document Link *
              </label>
              <input
                id="link-input"
                type="url"
                value={link}
                onChange={e => setLink(e.target.value)}
                placeholder="https://example.com/document"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-gray-900"
              />
            </div>

            <div>
              <label htmlFor="authors-input" className="block text-sm font-medium text-gray-700 mb-2">
                Authors (comma-separated)
              </label>
              <input
                id="authors-input"
                type="text"
                value={authors}
                onChange={e => setAuthors(e.target.value)}
                placeholder="John Doe, Jane Smith"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-gray-900"
              />
            </div>

            <div>
              <label htmlFor="summary-input" className="block text-sm font-medium text-gray-700 mb-2">
                Summary
              </label>
              <textarea
                id="summary-input"
                value={summary}
                onChange={e => setSummary(e.target.value)}
                placeholder="Brief summary of the document"
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none text-gray-900"
              />
            </div>

            <button
              onClick={uploadDoc}
              disabled={!file || !link.trim()}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium shadow-md"
            >
              Upload Document
            </button>
          </div>
        </div>

        {/* Delete Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Delete Document</h2>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
            <div className="flex-1">
              <label htmlFor="delete-input" className="block text-sm font-medium text-gray-700 mb-2">
                Enter the paper index to delete
              </label>
              <input
                id="delete-input"
                type="text"
                value={deletePaperIndex}
                onChange={e => setDeletePaperIndex(e.target.value)}
                placeholder="e.g., 1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-gray-900"
              />
            </div>
            <button
              onClick={deleteDocByIndex}
              disabled={!deletePaperIndex.trim()}
              className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium shadow-md"
            >
              Delete
            </button>
          </div>
        </div>

        {/* Documents List */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            Available Documents ({docs.length})
          </h2>
          
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
          ) : docs.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No documents available. Upload one to get started!</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {docs.map(doc => (
                <div key={doc.paper_index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="inline-block px-2 py-1 bg-indigo-100 text-indigo-800 text-xs font-semibold rounded">Index: {doc.paper_index}</span>
                      </div>
                      <h3 className="text-lg font-semibold text-gray-800 mb-2">📄 {doc.title}</h3>
                      {doc.authors && doc.authors.length > 0 && (
                        <p className="text-sm text-gray-600 mb-1">
                          <span className="font-medium">Authors:</span> {doc.authors.join(", ")}
                        </p>
                      )}
                      {doc.summary && (
                        <p className="text-sm text-gray-600 mb-2">
                          <span className="font-medium">Summary:</span> {doc.summary}
                        </p>
                      )}
                      {doc.link && (
                        <a href={doc.link} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:text-indigo-800 underline">
                          View Link →
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
