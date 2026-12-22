import useFetch from "../../../hooks/useFetch";
import { userService } from "../services/userService";

export default function useUsers(role, search = "") {
  return useFetch(() => userService.listByRole(role, search), [role, search]);
}
