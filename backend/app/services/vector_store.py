"""Persistent ChromaDB vector store for verified scheme document chunks."""

from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import chromadb


class VectorStore:
    def __init__(self, persist_dir: str, collection_name: str):
        path = Path(persist_dir)
        path.mkdir(parents=True, exist_ok=True)
        self.persist_dir = str(path)
        self.collection_name = collection_name
        self._client = chromadb.PersistentClient(path=self.persist_dir)
        self._collection = self._client.get_or_create_collection(
            name=collection_name,
            embedding_function=None,
            metadata={"hnsw:space": "cosine"},
        )

    def count_chunks(self) -> int:
        return int(self._collection.count())

    def has_document(self, document_id: str) -> bool:
        result = self._collection.get(
            where={"document_id": document_id},
            limit=1,
            include=["metadatas"],
        )
        return bool(result.get("ids"))

    def add_chunks(
        self,
        document_id: str,
        chunks: list[dict[str, Any]],
        embeddings: list[list[float]],
        metadata: dict[str, Any],
    ) -> int:
        if not chunks:
            return 0
        if len(chunks) != len(embeddings):
            raise ValueError("Chunk count and embedding count must match.")

        ids: list[str] = []
        documents: list[str] = []
        metadatas: list[dict[str, Any]] = []

        for chunk, embedding in zip(chunks, embeddings):
            page = int(chunk["page"])
            chunk_index = int(chunk["chunk_index"])
            ids.append(f"{document_id}:p{page}:c{chunk_index}")
            documents.append(chunk["text"])
            metadatas.append(
                {
                    "document_id": document_id,
                    "document_name": str(metadata["document_name"]),
                    "scheme_name": str(metadata["scheme_name"]),
                    "source_title": str(metadata["source_title"]),
                    "official_source_url": str(metadata["official_source_url"]),
                    "verification_date": str(metadata["verification_date"]),
                    "language": str(metadata["language"]),
                    "uploaded_at": str(metadata["uploaded_at"]),
                    "uploaded_by": str(metadata.get("uploaded_by", "")),
                    "page": page,
                    "chunk_index": chunk_index,
                    "chunk_count": len(chunks),
                    "embedding_model": str(metadata.get("embedding_model", "")),
                }
            )

        self._collection.add(
            ids=ids,
            documents=documents,
            embeddings=embeddings,
            metadatas=metadatas,
        )
        return len(ids)

    def query(self, embedding: list[float], top_k: int = 5) -> list[dict[str, Any]]:
        if self.count_chunks() == 0:
            return []

        result = self._collection.query(
            query_embeddings=[embedding],
            n_results=max(1, int(top_k)),
            include=["documents", "metadatas", "distances"],
        )

        ids = (result.get("ids") or [[]])[0]
        documents = (result.get("documents") or [[]])[0]
        metadatas = (result.get("metadatas") or [[]])[0]
        distances = (result.get("distances") or [[]])[0]

        chunks: list[dict[str, Any]] = []
        for chunk_id, text, metadata, distance in zip(
            ids, documents, metadatas, distances
        ):
            metadata = metadata or {}
            try:
                similarity = 1.0 - float(distance)
            except (TypeError, ValueError):
                similarity = 0.0
            chunks.append(
                {
                    "chunk_id": chunk_id,
                    "text": text or "",
                    "similarity": round(similarity, 4),
                    "document_id": str(metadata.get("document_id", "")),
                    "document_name": str(metadata.get("document_name", "")),
                    "scheme_name": str(metadata.get("scheme_name", "")),
                    "source_title": str(metadata.get("source_title", "")),
                    "official_source_url": str(
                        metadata.get("official_source_url", "")
                    ),
                    "verification_date": str(metadata.get("verification_date", "")),
                    "page": int(metadata.get("page", 0) or 0),
                    "chunk_index": int(metadata.get("chunk_index", 0) or 0),
                }
            )
        return chunks

    def list_documents(self) -> list[dict[str, Any]]:
        if self.count_chunks() == 0:
            return []

        result = self._collection.get(include=["metadatas"])
        metadatas = result.get("metadatas") or []
        documents: dict[str, dict[str, Any]] = {}

        for metadata in metadatas:
            if not metadata:
                continue
            document_id = str(metadata.get("document_id", ""))
            if not document_id:
                continue
            entry = documents.setdefault(
                document_id,
                {
                    "document_id": document_id,
                    "document_name": str(metadata.get("document_name", "")),
                    "scheme_name": str(metadata.get("scheme_name", "")),
                    "source_title": str(metadata.get("source_title", "")),
                    "official_source_url": str(
                        metadata.get("official_source_url", "")
                    ),
                    "verification_date": str(
                        metadata.get("verification_date", "")
                    ),
                    "language": str(metadata.get("language", "")),
                    "uploaded_at": str(metadata.get("uploaded_at", "")),
                    "embedding_model": str(metadata.get("embedding_model", "")),
                    "chunk_count": 0,
                    "pages": set(),
                },
            )
            entry["chunk_count"] += 1
            page = metadata.get("page")
            if isinstance(page, int) and page > 0:
                entry["pages"].add(page)

        items = []
        for entry in documents.values():
            entry["pages"] = sorted(entry["pages"])
            items.append(entry)

        items.sort(key=lambda item: item["document_name"].lower())
        return items

    def count_documents(self) -> int:
        return len(self.list_documents())
