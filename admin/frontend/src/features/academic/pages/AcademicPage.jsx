import ReferenceSection from "../components/ReferenceSection";

export default function AcademicPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Départements, spécialités et promotions</h1>
      <div className="grid gap-4 lg:grid-cols-3">
        <ReferenceSection kind="departements" title="Départements" />
        <ReferenceSection kind="specialites" title="Spécialités" />
        <ReferenceSection kind="promotions" title="Promotions" />
      </div>
    </div>
  );
}
