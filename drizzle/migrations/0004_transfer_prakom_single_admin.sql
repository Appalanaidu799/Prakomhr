CREATE OR REPLACE FUNCTION public.handle_new_prakom_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
  INSERT INTO public.profiles(id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  IF lower(NEW.email) = 'naidu@prakom.in' THEN
    INSERT INTO public.user_roles(user_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$function$;
CREATE OR REPLACE FUNCTION public.is_authorized_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles r JOIN auth.users u ON u.id = r.user_id
    WHERE r.user_id = auth.uid() AND r.role = 'admin'
      AND lower(u.email) = 'naidu@prakom.in' AND u.email_confirmed_at IS NOT NULL
  );
$function$;
INSERT INTO public.profiles(id)
SELECT id FROM auth.users WHERE lower(email) = 'naidu@prakom.in'
ON CONFLICT DO NOTHING;
INSERT INTO public.user_roles(user_id)
SELECT id FROM auth.users WHERE lower(email) = 'naidu@prakom.in' AND email_confirmed_at IS NOT NULL
ON CONFLICT (singleton) DO UPDATE SET user_id = EXCLUDED.user_id, role = 'admin';