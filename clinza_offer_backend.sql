-- Applied to production 2026-12-27 IST; one-time schema migration. Parent stock initialized separately with a guarded update. Do not rerun against production.
BEGIN;
CREATE TABLE public.offer_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 80),
  email text NOT NULL CHECK (length(email)<=254 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone text CHECK (phone IS NULL OR phone ~ '^[6-9][0-9]{9}$'),
  consent boolean NOT NULL CHECK (consent),
  marketing_consent boolean NOT NULL DEFAULT false,
  source text NOT NULL CHECK (source='shirt-pant-combos'),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.offer_signups ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.offer_signups FROM PUBLIC, anon, authenticated;
GRANT INSERT(name,email,phone,consent,marketing_consent,source) ON public.offer_signups TO anon,authenticated;
GRANT SELECT ON public.offer_signups TO authenticated;
CREATE POLICY "Offer signup submit only" ON public.offer_signups FOR INSERT TO anon,authenticated WITH CHECK (consent AND source='shirt-pant-combos');
CREATE POLICY "Clinza admin reads offer signups" ON public.offer_signups FOR SELECT TO authenticated USING ((SELECT auth.jwt()->>'email')='sastaelectronic6@gmail.com' AND (SELECT public.check_admin_role(ARRAY['Super Admin','Admin'])));
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS subtotal numeric(12,2), ADD COLUMN IF NOT EXISTS discount numeric(12,2), ADD COLUMN IF NOT EXISTS shipping_fee numeric(12,2), ADD COLUMN IF NOT EXISTS tax numeric(12,2), ADD COLUMN IF NOT EXISTS coupon_code text, ADD COLUMN IF NOT EXISTS courier_partner text, ADD COLUMN IF NOT EXISTS tracking_number text, ADD COLUMN IF NOT EXISTS payment_status text;

CREATE SCHEMA IF NOT EXISTS clinza_private;
REVOKE ALL ON SCHEMA clinza_private FROM PUBLIC, anon, authenticated;
CREATE FUNCTION clinza_private.reserve_outfits() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $fn$
DECLARE row_item jsonb; pr record; grouped record; paid_combos integer:=0; gifts integer:=0; gift_combo boolean:=false; sub numeric:=0; expected_discount numeric:=0; qty integer; line_price numeric; is_combo boolean;
BEGIN
IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(NEW.items) j WHERE j->>'productId' LIKE 'prod-clz-out-%') THEN RETURN NEW; END IF;
IF NEW.status<>'Pending' OR NEW.payment_method<>'COD' THEN RAISE EXCEPTION 'Invalid checkout status'; END IF;
FOR row_item IN SELECT j FROM jsonb_array_elements(NEW.items) j LOOP
SELECT id,collection,price,category,name,variants INTO pr FROM public.products WHERE id=row_item->>'productId';
IF NOT FOUND THEN RAISE EXCEPTION 'Unknown order product'; END IF;
IF COALESCE(row_item->>'quantity','') !~ '^[1-9][0-9]?$' THEN RAISE EXCEPTION 'Invalid quantity'; END IF;
qty:=(row_item->>'quantity')::int; line_price:=COALESCE((row_item->>'price')::numeric,-1); is_combo:=pr.collection='combos' OR lower(pr.category) LIKE '%combo%' OR lower(pr.name) LIKE '%combo%';
IF pr.collection='shirt-pant-combos' AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(pr.variants) v WHERE v->>'size'=row_item->>'size' AND lower(v->>'colorName')=lower(row_item->>'color') AND v->>'status' NOT IN ('Out of Stock','Inactive')) THEN RAISE EXCEPTION 'Selected outfit sizes unavailable'; END IF;
IF line_price=0 THEN gifts:=gifts+qty; gift_combo:=gift_combo OR is_combo; ELSIF line_price=pr.price THEN sub:=sub+qty*line_price; IF is_combo THEN paid_combos:=paid_combos+qty; END IF; ELSE RAISE EXCEPTION 'Invalid order price'; END IF;
END LOOP;
IF gifts>1 OR (gifts>0 AND (paid_combos<2 OR (paid_combos>=5 AND NOT gift_combo) OR (paid_combos BETWEEN 2 AND 4 AND gift_combo))) THEN RAISE EXCEPTION 'Invalid gift selection'; END IF;
IF paid_combos IN(1,3,4) THEN expected_discount:=round(sub*0.10); END IF;
IF paid_combos<1 OR NEW.total_amount<>sub-expected_discount OR COALESCE(NEW.subtotal,-1)<>sub OR COALESCE(NEW.discount,-1)<>expected_discount OR COALESCE(NEW.shipping_fee,-1)<>0 OR COALESCE(NEW.tax,-1)<>0 THEN RAISE EXCEPTION 'Cart totals changed, please review checkout'; END IF;
FOR grouped IN SELECT j->>'productId' AS pid,sum((j->>'quantity')::integer)::integer AS qty FROM jsonb_array_elements(NEW.items) j WHERE j->>'productId' LIKE 'prod-clz-out-%' GROUP BY 1 ORDER BY 1 LOOP
UPDATE public.products p SET stock_quantity=p.stock_quantity-grouped.qty,stock_status=CASE WHEN p.stock_quantity-grouped.qty=0 THEN 'Out of Stock' WHEN p.stock_quantity-grouped.qty<=5 THEN 'Low Stock' ELSE 'In Stock' END WHERE p.id=grouped.pid AND p.collection='shirt-pant-combos' AND p.stock_quantity>=grouped.qty;
IF NOT FOUND THEN RAISE EXCEPTION 'Not enough outfit stock'; END IF;
END LOOP; RETURN NEW;
END; $fn$;
REVOKE ALL ON FUNCTION clinza_private.reserve_outfits() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER reserve_outfit_stock AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION clinza_private.reserve_outfits();

CREATE FUNCTION public.get_guest_order_by_id_v2(p_order_id text,p_contact text)
RETURNS TABLE(out_id text,out_status text,out_created_at timestamptz,out_destination_city text,out_destination_state text,out_destination_pincode text,out_tracking_history jsonb,out_items jsonb,out_subtotal numeric,out_discount numeric,out_shipping_fee numeric,out_tax numeric,out_total_amount numeric,out_payment_method text,out_payment_status text,out_courier_partner text,out_tracking_number text)
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $fn$
SELECT o.id,o.status,o.created_at,o.customer->>'city',o.customer->>'state',o.customer->>'pincode',o.tracking_history,
COALESCE((SELECT jsonb_agg(jsonb_build_object('productId',j->>'productId','name',j->>'name','quantity',j->>'quantity','size',j->>'size','color',j->>'color','image',j->>'image','price',j->>'price')) FROM jsonb_array_elements(o.items) j),'[]'::jsonb),
o.subtotal,o.discount,o.shipping_fee,o.tax,o.total_amount,o.payment_method,o.payment_status,o.courier_partner,o.tracking_number
FROM public.orders o WHERE lower(o.id)=lower(btrim(p_order_id)) AND (
 (p_contact ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' AND lower(btrim(o.customer->>'email'))=lower(btrim(p_contact)))
 OR (right(regexp_replace(p_contact,'[^0-9]','','g'),10) ~ '^[0-9]{10}$' AND length(regexp_replace(p_contact,'[^0-9]','','g')) IN(10,12) AND length(regexp_replace(o.customer->>'phone','[^0-9]','','g')) IN(10,12) AND right(regexp_replace(o.customer->>'phone','[^0-9]','','g'),10)=right(regexp_replace(p_contact,'[^0-9]','','g'),10))
);
$fn$;
REVOKE ALL ON FUNCTION public.get_guest_order_by_id_v2(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_guest_order_by_id_v2(text,text) TO anon,authenticated;
COMMIT;
SELECT to_regclass('public.offer_signups') AS lead_table, to_regprocedure('public.get_guest_order_by_id_v2(text,text)') AS tracking_lookup, EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='reserve_outfit_stock') AS stock_trigger;