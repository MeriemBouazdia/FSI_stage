import useFetch from "../../../hooks/useFetch";
import { academicService } from "../services/academicService";

export default function useAcademic(kind) {
  return useFetch(() => academicService.list(kind), [kind]);
}
