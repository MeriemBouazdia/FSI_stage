import { http } from "../../../services/api";

export const operationsService = {
  dashboard: () => http.get("/operations/dashboard").then(r=>r.data),
  sheets: (params={}) => http.get("/operations/sheets",{params}).then(r=>r.data),
  availableSheets: () => http.get("/operations/available-sheets").then(r=>r.data),
  createSheet: (data) => http.post("/operations/sheets",data).then(r=>r.data),
  distribute: (data) => http.post("/operations/distribute",data).then(r=>r.data),
  returnDocument: (id, returnedAt) => http.post(`/operations/return/${id}`, { returnedAt }).then(r=>r.data),
  tracking: (params={}) => http.get("/operations/tracking",{params}).then(r=>r.data),
  exportTracking: async () => {
    const response=await http.get("/operations/tracking/export",{responseType:"blob"});
    const url=URL.createObjectURL(response.data);
    const link=document.createElement("a"); link.href=url; link.download="suivi_documents.xlsx"; link.click(); URL.revokeObjectURL(url);
  },
  requests: () => http.get("/requests").then(r=>r.data),
  submitRequest: (studentIds) => http.post("/requests",{studentIds}).then(r=>r.data),
  updateRequestStatus: (id,status,adminComment) => http.patch(`/requests/${id}/status`,{status,adminComment}).then(r=>r.data),
};
