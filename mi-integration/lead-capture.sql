-- Apply only after the Roost schema, in a dedicated MI test project.
-- Contact details are deliberately separate from member-visible profiles.
CREATE TABLE IF NOT EXISTS public.mi_registration_leads (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mi_registration_leads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.mi_registration_leads FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.mi_registration_leads TO service_role;

CREATE OR REPLACE FUNCTION public.mi_capture_registration_lead()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  -- A registration that lacks the required MI contact details is not exported.
  -- Other auth providers and pre-existing accounts are left untouched.
  IF length(trim(coalesce(NEW.raw_user_meta_data->>'phone', ''))) > 0 THEN
    INSERT INTO public.mi_registration_leads (user_id, full_name, email, phone, created_at)
    VALUES (NEW.id, coalesce(NEW.raw_user_meta_data->>'display_name',''), coalesce(NEW.email,''),
      NEW.raw_user_meta_data->>'phone', NEW.created_at)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.mi_capture_registration_lead() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS mi_capture_registration_lead ON auth.users;
CREATE TRIGGER mi_capture_registration_lead AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.mi_capture_registration_lead();
