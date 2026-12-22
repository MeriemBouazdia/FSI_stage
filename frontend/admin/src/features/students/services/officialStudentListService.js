import { http } from "../../../services/api";

export const officialStudentListService = {
  history: async () => (await http.get("/official-student-lists")).data,
  importList: async (academicYear, file) => {
    const form = new FormData();
    form.append("academicYear", academicYear);
    form.append("file", file);
    return (await http.post("/official-student-lists/import", form)).data;
  },
  detail: async (id) => (await http.get(`/official-student-lists/${id}`)).data,
  confirm: async (id) => (await http.post(`/official-student-lists/${id}/confirm`)).data,
  discard: (id) => http.delete(`/official-student-lists/${id}`),
  alerts: async (status) => (await http.get("/official-student-lists/alerts", { params: { status } })).data,
  reviewAlert: async (id, reviewNote) => (await http.patch(
    `/official-student-lists/alerts/${id}/review`,
    { reviewNote },
  )).data,
};
