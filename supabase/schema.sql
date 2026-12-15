


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."rate_limit_check_and_record"("p_bucket" "text", "p_max" integer, "p_window" interval) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  v_count int;
BEGIN
  IF p_bucket IS NULL OR length(p_bucket) = 0 OR length(p_bucket) > 200 THEN
    RAISE EXCEPTION 'invalid bucket';
  END IF;
  IF p_max <= 0 OR p_max > 1000 THEN
    RAISE EXCEPTION 'invalid max';
  END IF;

  SELECT count(*) INTO v_count
  FROM public.rate_limits
  WHERE bucket = p_bucket
    AND created_at > now() - p_window;

  IF v_count >= p_max THEN
    RETURN false;
  END IF;

  INSERT INTO public.rate_limits (bucket) VALUES (p_bucket);
  RETURN true;
END;
$$;


ALTER FUNCTION "public"."rate_limit_check_and_record"("p_bucket" "text", "p_max" integer, "p_window" interval) OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."admin_users" (
    "user_id" "uuid" NOT NULL
);


ALTER TABLE "public"."admin_users" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."collections" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category" "text" NOT NULL,
    "name" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "collections_category_check" CHECK (("category" = ANY (ARRAY['Lips'::"text", 'Eyes'::"text", 'Face'::"text"])))
);


ALTER TABLE "public"."collections" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."discounts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid",
    "type" "text" NOT NULL,
    "value" numeric NOT NULL,
    "starts_at" timestamp with time zone,
    "ends_at" timestamp with time zone,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "variant_id" "uuid",
    CONSTRAINT "discounts_scope_check" CHECK ((("product_id" IS NOT NULL) <> ("variant_id" IS NOT NULL))),
    CONSTRAINT "discounts_type_check" CHECK (("type" = ANY (ARRAY['percent'::"text", 'flat'::"text"]))),
    CONSTRAINT "discounts_value_check" CHECK (("value" > (0)::numeric))
);


ALTER TABLE "public"."discounts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."product_variants" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "product_id" "uuid" NOT NULL,
    "shade_name" "text" NOT NULL,
    "shade_color" "text",
    "description" "text",
    "image_url" "text",
    "price_override" numeric(10,2),
    "is_active" boolean DEFAULT true NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "about_product" "text",
    "what_makes_unique" "text",
    "how_to_use" "text",
    "ingredients" "text",
    "additional_info" "text"
);


ALTER TABLE "public"."product_variants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."products" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "tagline" "text",
    "description" "text",
    "base_price" numeric(10,2) NOT NULL,
    "category" "text" NOT NULL,
    "collection" "text",
    "is_active" boolean DEFAULT true NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "about_product" "text",
    "what_makes_unique" "text",
    "how_to_use" "text",
    "ingredients" "text",
    "additional_info" "text",
    "buy_url" "text",
    "slug" "text" NOT NULL,
    CONSTRAINT "products_category_check" CHECK (("category" = ANY (ARRAY['Lips'::"text", 'Eyes'::"text", 'Face'::"text"])))
);


ALTER TABLE "public"."products" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."promotions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "discount_type" "text" NOT NULL,
    "discount_value" numeric NOT NULL,
    "scope" "text" DEFAULT 'all'::"text" NOT NULL,
    "scope_value" "text",
    "starts_at" timestamp with time zone,
    "ends_at" timestamp with time zone,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "promotions_discount_type_check" CHECK (("discount_type" = ANY (ARRAY['percent'::"text", 'flat'::"text"]))),
    CONSTRAINT "promotions_discount_value_check" CHECK (("discount_value" > (0)::numeric)),
    CONSTRAINT "promotions_scope_check" CHECK (("scope" = ANY (ARRAY['all'::"text", 'category'::"text"])))
);


ALTER TABLE "public"."promotions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."rate_limits" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "bucket" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."rate_limits" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."testimonials" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "author_name" "text" NOT NULL,
    "author_email" "text",
    "title" "text" NOT NULL,
    "content" "text" NOT NULL,
    "status" "text" DEFAULT 'pending'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    CONSTRAINT "testimonials_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."testimonials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."variant_images" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "variant_id" "uuid" NOT NULL,
    "url" "text" NOT NULL,
    "storage_path" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."variant_images" OWNER TO "postgres";


ALTER TABLE ONLY "public"."admin_users"
    ADD CONSTRAINT "admin_users_pkey" PRIMARY KEY ("user_id");



ALTER TABLE ONLY "public"."collections"
    ADD CONSTRAINT "collections_category_name_key" UNIQUE ("category", "name");



ALTER TABLE ONLY "public"."collections"
    ADD CONSTRAINT "collections_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."discounts"
    ADD CONSTRAINT "discounts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."discounts"
    ADD CONSTRAINT "discounts_product_id_unique" UNIQUE ("product_id");



ALTER TABLE ONLY "public"."discounts"
    ADD CONSTRAINT "discounts_variant_id_unique" UNIQUE ("variant_id");



ALTER TABLE ONLY "public"."product_variants"
    ADD CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."products"
    ADD CONSTRAINT "products_slug_unique" UNIQUE ("slug");



ALTER TABLE ONLY "public"."promotions"
    ADD CONSTRAINT "promotions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."rate_limits"
    ADD CONSTRAINT "rate_limits_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."testimonials"
    ADD CONSTRAINT "testimonials_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."variant_images"
    ADD CONSTRAINT "variant_images_pkey" PRIMARY KEY ("id");



CREATE INDEX "collections_category_sort_idx" ON "public"."collections" USING "btree" ("category", "sort_order");



CREATE INDEX "discounts_product_id_idx" ON "public"."discounts" USING "btree" ("product_id");



CREATE INDEX "idx_testimonials_sort_order" ON "public"."testimonials" USING "btree" ("sort_order") WHERE ("status" = 'approved'::"text");



CREATE INDEX "product_variants_product_id_idx" ON "public"."product_variants" USING "btree" ("product_id");



CREATE INDEX "products_slug_idx" ON "public"."products" USING "btree" ("slug");



CREATE INDEX "promotions_active_idx" ON "public"."promotions" USING "btree" ("is_active", "starts_at", "ends_at");



CREATE INDEX "rate_limits_bucket_created_idx" ON "public"."rate_limits" USING "btree" ("bucket", "created_at" DESC);



CREATE INDEX "variant_images_variant_idx" ON "public"."variant_images" USING "btree" ("variant_id", "sort_order");



ALTER TABLE ONLY "public"."admin_users"
    ADD CONSTRAINT "admin_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."discounts"
    ADD CONSTRAINT "discounts_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."discounts"
    ADD CONSTRAINT "discounts_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."product_variants"
    ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."variant_images"
    ADD CONSTRAINT "variant_images_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE CASCADE;



CREATE POLICY "Public read" ON "public"."product_variants" FOR SELECT USING (true);



CREATE POLICY "Public read" ON "public"."products" FOR SELECT USING (true);



ALTER TABLE "public"."admin_users" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "admin_users_self_select" ON "public"."admin_users" FOR SELECT TO "authenticated" USING (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."collections" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "collections_admin_delete" ON "public"."collections" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "collections_admin_insert" ON "public"."collections" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "collections_admin_update" ON "public"."collections" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "collections_public_read" ON "public"."collections" FOR SELECT USING (true);



ALTER TABLE "public"."discounts" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "discounts_admin_delete" ON "public"."discounts" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "discounts_admin_insert" ON "public"."discounts" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "discounts_admin_update" ON "public"."discounts" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



ALTER TABLE "public"."product_variants" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "product_variants_admin_delete" ON "public"."product_variants" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "product_variants_admin_update" ON "public"."product_variants" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "product_variants_admin_write" ON "public"."product_variants" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



ALTER TABLE "public"."products" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "products_admin_delete" ON "public"."products" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "products_admin_update" ON "public"."products" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "products_admin_write" ON "public"."products" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



ALTER TABLE "public"."promotions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "promotions_admin_delete" ON "public"."promotions" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "promotions_admin_insert" ON "public"."promotions" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "promotions_admin_update" ON "public"."promotions" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "promotions_public_read" ON "public"."promotions" FOR SELECT USING (("is_active" = true));



CREATE POLICY "public read discounts" ON "public"."discounts" FOR SELECT TO "authenticated", "anon" USING (true);



ALTER TABLE "public"."rate_limits" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "rate_limits_admin_delete" ON "public"."rate_limits" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "rate_limits_admin_select" ON "public"."rate_limits" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "rate_limits_anon_insert" ON "public"."rate_limits" FOR INSERT TO "authenticated", "anon" WITH CHECK (true);



ALTER TABLE "public"."testimonials" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "testimonials_admin_delete" ON "public"."testimonials" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "testimonials_admin_select" ON "public"."testimonials" FOR SELECT TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "testimonials_admin_update" ON "public"."testimonials" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "testimonials_public_insert" ON "public"."testimonials" FOR INSERT TO "authenticated", "anon" WITH CHECK (("status" = 'pending'::"text"));



CREATE POLICY "testimonials_public_read_approved" ON "public"."testimonials" FOR SELECT TO "anon" USING (("status" = 'approved'::"text"));



ALTER TABLE "public"."variant_images" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "variant_images_admin_delete" ON "public"."variant_images" FOR DELETE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "variant_images_admin_insert" ON "public"."variant_images" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "variant_images_admin_update" ON "public"."variant_images" FOR UPDATE TO "authenticated" USING ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users"))) WITH CHECK ((( SELECT "auth"."uid"() AS "uid") IN ( SELECT "admin_users"."user_id"
   FROM "public"."admin_users")));



CREATE POLICY "variant_images_public_read" ON "public"."variant_images" FOR SELECT USING (true);





ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";






















































































































































GRANT ALL ON FUNCTION "public"."rate_limit_check_and_record"("p_bucket" "text", "p_max" integer, "p_window" interval) TO "anon";
GRANT ALL ON FUNCTION "public"."rate_limit_check_and_record"("p_bucket" "text", "p_max" integer, "p_window" interval) TO "authenticated";
GRANT ALL ON FUNCTION "public"."rate_limit_check_and_record"("p_bucket" "text", "p_max" integer, "p_window" interval) TO "service_role";


















GRANT ALL ON TABLE "public"."admin_users" TO "anon";
GRANT ALL ON TABLE "public"."admin_users" TO "authenticated";
GRANT ALL ON TABLE "public"."admin_users" TO "service_role";



GRANT ALL ON TABLE "public"."collections" TO "anon";
GRANT ALL ON TABLE "public"."collections" TO "authenticated";
GRANT ALL ON TABLE "public"."collections" TO "service_role";



GRANT ALL ON TABLE "public"."discounts" TO "anon";
GRANT ALL ON TABLE "public"."discounts" TO "authenticated";
GRANT ALL ON TABLE "public"."discounts" TO "service_role";



GRANT ALL ON TABLE "public"."product_variants" TO "anon";
GRANT ALL ON TABLE "public"."product_variants" TO "authenticated";
GRANT ALL ON TABLE "public"."product_variants" TO "service_role";



GRANT ALL ON TABLE "public"."products" TO "anon";
GRANT ALL ON TABLE "public"."products" TO "authenticated";
GRANT ALL ON TABLE "public"."products" TO "service_role";



GRANT ALL ON TABLE "public"."promotions" TO "anon";
GRANT ALL ON TABLE "public"."promotions" TO "authenticated";
GRANT ALL ON TABLE "public"."promotions" TO "service_role";



GRANT ALL ON TABLE "public"."rate_limits" TO "anon";
GRANT ALL ON TABLE "public"."rate_limits" TO "authenticated";
GRANT ALL ON TABLE "public"."rate_limits" TO "service_role";



GRANT ALL ON TABLE "public"."testimonials" TO "anon";
GRANT ALL ON TABLE "public"."testimonials" TO "authenticated";
GRANT ALL ON TABLE "public"."testimonials" TO "service_role";



GRANT ALL ON TABLE "public"."variant_images" TO "anon";
GRANT ALL ON TABLE "public"."variant_images" TO "authenticated";
GRANT ALL ON TABLE "public"."variant_images" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































