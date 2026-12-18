BEGIN;

DROP TRIGGER IF EXISTS trg_protect_document_distribution_lifecycle
  ON public.document_distributions;
CREATE TRIGGER trg_protect_document_distribution_lifecycle
  BEFORE INSERT OR UPDATE OR DELETE ON public.document_distributions
  FOR EACH ROW EXECUTE FUNCTION public.protect_document_distribution_lifecycle();

DROP TRIGGER IF EXISTS trg_sync_document_sheet_status
  ON public.document_distributions;
CREATE TRIGGER trg_sync_document_sheet_status
  AFTER INSERT OR UPDATE OF status ON public.document_distributions
  FOR EACH ROW EXECUTE FUNCTION public.sync_document_sheet_status();

DROP TRIGGER IF EXISTS trg_protect_document_sheet_status
  ON public.document_sheets;
CREATE TRIGGER trg_protect_document_sheet_status
  BEFORE UPDATE OF status ON public.document_sheets
  FOR EACH ROW EXECUTE FUNCTION public.protect_document_sheet_status();

COMMIT;
