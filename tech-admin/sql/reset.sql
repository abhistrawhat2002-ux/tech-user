-- DESTRUCTIVE: deletes all non-extension tables/data, views, materialized
-- views, standalone sequences, and functions/procedures in the public schema.
-- It leaves Supabase-managed schemas and extension-owned objects alone.
-- Make a database backup and verify the project before running this script.

BEGIN;

DO $$
DECLARE
  object_record RECORD;
BEGIN
  FOR object_record IN
    SELECT namespace.nspname AS schemaname, relation.relname AS tablename
      FROM pg_class AS relation
      JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
     WHERE namespace.nspname = 'public'
       AND relation.relkind IN ('r', 'p')
       AND NOT EXISTS (
         SELECT 1
           FROM pg_depend AS dependency
           JOIN pg_extension AS ext ON ext.oid = dependency.refobjid
          WHERE dependency.classid = 'pg_class'::regclass
            AND dependency.refclassid = 'pg_extension'::regclass
            AND dependency.objid = relation.oid
            AND dependency.deptype = 'e'
       )
  LOOP
    EXECUTE format('DROP TABLE IF EXISTS %I.%I CASCADE',
      object_record.schemaname, object_record.tablename);
  END LOOP;

  FOR object_record IN
    SELECT namespace.nspname, relation.relname, relation.relkind
      FROM pg_class AS relation
      JOIN pg_namespace AS namespace ON namespace.oid = relation.relnamespace
     WHERE namespace.nspname = 'public'
       AND relation.relkind IN ('v', 'm')
       AND NOT EXISTS (
         SELECT 1
           FROM pg_depend AS dependency
           JOIN pg_extension AS ext ON ext.oid = dependency.refobjid
          WHERE dependency.classid = 'pg_class'::regclass
            AND dependency.refclassid = 'pg_extension'::regclass
            AND dependency.objid = relation.oid
            AND dependency.deptype = 'e'
       )
  LOOP
    IF object_record.relkind = 'm' THEN
      EXECUTE format('DROP MATERIALIZED VIEW IF EXISTS %I.%I CASCADE',
        object_record.nspname, object_record.relname);
    ELSE
      EXECUTE format('DROP VIEW IF EXISTS %I.%I CASCADE',
        object_record.nspname, object_record.relname);
    END IF;
  END LOOP;

  FOR object_record IN
    SELECT sequence_namespace.nspname, sequence_class.relname
      FROM pg_class AS sequence_class
      JOIN pg_namespace AS sequence_namespace
        ON sequence_namespace.oid = sequence_class.relnamespace
     WHERE sequence_namespace.nspname = 'public'
       AND sequence_class.relkind = 'S'
       AND NOT EXISTS (
         SELECT 1
           FROM pg_depend AS dependency
           JOIN pg_extension AS ext ON ext.oid = dependency.refobjid
          WHERE dependency.classid = 'pg_class'::regclass
            AND dependency.refclassid = 'pg_extension'::regclass
            AND dependency.objid = sequence_class.oid
            AND dependency.deptype = 'e'
       )
  LOOP
    EXECUTE format('DROP SEQUENCE IF EXISTS %I.%I CASCADE',
      object_record.nspname, object_record.relname);
  END LOOP;

  FOR object_record IN
    SELECT p.oid,
           p.proname,
           p.prokind,
           pg_get_function_identity_arguments(p.oid) AS identity_arguments
      FROM pg_proc AS p
      JOIN pg_namespace AS namespace ON namespace.oid = p.pronamespace
     WHERE namespace.nspname = 'public'
       AND p.prokind IN ('f', 'p')
       AND NOT EXISTS (
         SELECT 1
           FROM pg_depend AS dependency
           JOIN pg_extension AS ext
             ON ext.oid = dependency.refobjid
          WHERE dependency.classid = 'pg_proc'::regclass
            AND dependency.refclassid = 'pg_extension'::regclass
            AND dependency.objid = p.oid
            AND dependency.deptype = 'e'
       )
  LOOP
    EXECUTE format('DROP %s IF EXISTS %I.%I(%s) CASCADE',
      CASE WHEN object_record.prokind = 'p' THEN 'PROCEDURE' ELSE 'FUNCTION' END,
      'public', object_record.proname, object_record.identity_arguments);
  END LOOP;
END;
$$;

COMMIT;
