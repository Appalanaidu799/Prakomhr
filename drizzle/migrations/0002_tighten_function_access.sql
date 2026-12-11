REVOKE ALL ON FUNCTION public.is_authorized_admin() FROM anon;
REVOKE ALL ON FUNCTION public.handle_new_prakom_user() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_authorized_admin() TO authenticated;