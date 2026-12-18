import useFetch from "../../../hooks/useFetch";
import { applicationService } from "../services/applicationService";
export const useAllApplications = () => useFetch(applicationService.all);
export const useMyApplications = (uid) => useFetch(() => applicationService.mine(uid), [uid]);
