import useAcademic from "../hooks/useAcademic";
import { academicService } from "../services/academicService";
import ReferenceList from "./ReferenceList";
import PageState from "../../../components/common/PageState";

export default function ReferenceSection({ kind, title }) {
  const { data, loading, error, reload } = useAcademic(kind);
  const add = async (nom) => { await academicService.add(kind, nom); reload(); };
  const remove = async (i) => { await academicService.remove(kind, i.id); reload(); };
  return (
    <PageState loading={loading} error={error}>
      <ReferenceList title={title} items={data || []} onAdd={kind==="departements"?add:undefined} />
    </PageState>
  );
}
