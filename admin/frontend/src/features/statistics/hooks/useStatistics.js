import useFetch from "../../../hooks/useFetch";
import { statisticsService } from "../services/statisticsService";

export const useDashboardStats = (user) => useFetch(() => statisticsService.dashboard(user), [user.id]);
export const useGlobalStats = () => useFetch(statisticsService.global);
