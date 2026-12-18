import useFetch from "../../../hooks/useFetch";
import { campaignService } from "../services/campaignService";

export default function useCampaigns() {
  return useFetch(campaignService.list);
}
