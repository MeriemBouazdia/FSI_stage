import { http } from "../../../services/api";

export const requiredDocumentService = {
  list: async () => (await http.get("/required-documents")).data,
  save: async (id, values) => {
    const form = new FormData();
    form.append("documentName", values.documentName);
    form.append("description", values.description);
    form.append("category", values.category);
    form.append("isRequired", String(values.isRequired));
    form.append("isActive", String(values.isActive));
    if (values.file) form.append("file", values.file);
    const response = id
      ? await http.put(`/required-documents/${id}`, form)
      : await http.post("/required-documents", form);
    return response.data;
  },
  remove: (id) => http.delete(`/required-documents/${id}`),
  file: async (id, download = false) => (await http.get(
    `/required-documents/${id}/file${download ? "?download=true" : ""}`,
    { responseType: "blob" },
  )).data,
  download: async (doc) => {
    const blob = await requiredDocumentService.file(doc.id, true);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${doc.documentName}.pdf`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
