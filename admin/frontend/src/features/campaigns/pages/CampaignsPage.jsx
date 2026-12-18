import useCampaigns from "../hooks/useCampaigns";
import { campaignService } from "../services/campaignService";
import CampaignForm from "../components/CampaignForm";
import CampaignList from "../components/CampaignList";
import PageState from "../../../components/common/PageState";

export default function CampaignsPage() {
  const { data, loading, error, reload } = useCampaigns();
  const create = async (c) => { await campaignService.create(c); reload(); };
  const toggle = async (c) => { await campaignService.toggle(c.id); reload(); };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Périodes et campagnes de stage</h1>
      <CampaignForm onSubmit={create} />
      <PageState loading={loading} error={error} empty={data && !data.length} emptyText="Aucune période définie.">
        <CampaignList items={data || []} onToggle={toggle} />
      </PageState>
    </div>
  );
}
