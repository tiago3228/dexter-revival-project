CREATE TABLE public.player_saves (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  save_key text NOT NULL,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, save_key),
  CONSTRAINT player_saves_key_len CHECK (char_length(save_key) BETWEEN 1 AND 120),
  CONSTRAINT player_saves_value_len CHECK (char_length(value) <= 400000)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_saves TO authenticated;
GRANT ALL ON public.player_saves TO service_role;

ALTER TABLE public.player_saves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players read own saves" ON public.player_saves
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Players insert own saves" ON public.player_saves
  FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Players update own saves" ON public.player_saves
  FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Players delete own saves" ON public.player_saves
  FOR DELETE TO authenticated USING (user_id = (select auth.uid()));