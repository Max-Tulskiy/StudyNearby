--
-- PostgreSQL database dump
--


-- Dumped from database version 16.15 (Debian 16.15-1.pgdg12+2)
-- Dumped by pg_dump version 16.15 (Debian 16.15-1.pgdg12+2)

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

--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: postgis; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA public;


--
-- Name: EXTENSION postgis; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION postgis IS 'PostGIS geometry and geography spatial types and functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: accredited_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.accredited_groups (
    id bigint NOT NULL,
    institution_id bigint NOT NULL,
    code text NOT NULL,
    level text NOT NULL,
    name text DEFAULT ''::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_id integer,
    retrieved_at timestamp with time zone,
    status text DEFAULT 'auto'::text NOT NULL,
    published boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_accredited_groups_code CHECK ((code ~ '^\d\d\.00\.00$'::text)),
    CONSTRAINT ck_accredited_groups_level CHECK ((level = ANY (ARRAY['spo'::text, 'bachelor'::text, 'specialist'::text, 'master'::text, 'postgraduate'::text]))),
    CONSTRAINT ck_accredited_groups_published_has_source CHECK (((NOT published) OR ((source_id IS NOT NULL) AND (retrieved_at IS NOT NULL)))),
    CONSTRAINT ck_accredited_groups_status CHECK ((status = ANY (ARRAY['auto'::text, 'reviewed'::text])))
);


--
-- Name: accredited_groups_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.accredited_groups_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: accredited_groups_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.accredited_groups_id_seq OWNED BY public.accredited_groups.id;


--
-- Name: admission_stat_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admission_stat_history (
    id bigint NOT NULL,
    stat_id bigint NOT NULL,
    replaced_at timestamp with time zone DEFAULT now() NOT NULL,
    budget_places integer,
    paid_places integer,
    tuition integer,
    passing_score numeric(6,2),
    average_score numeric(6,2),
    evidence text DEFAULT ''::text NOT NULL,
    total_places integer,
    CONSTRAINT ck_admission_stat_history_total_places CHECK ((total_places >= 0))
);


--
-- Name: admission_stat_history_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.admission_stat_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: admission_stat_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.admission_stat_history_id_seq OWNED BY public.admission_stat_history.id;


--
-- Name: admission_stats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.admission_stats (
    id bigint NOT NULL,
    program_id bigint NOT NULL,
    year integer NOT NULL,
    study_form text DEFAULT 'full_time'::text NOT NULL,
    score_kind text NOT NULL,
    budget_places integer,
    paid_places integer,
    tuition integer,
    passing_score numeric(6,2),
    average_score numeric(6,2),
    evidence text DEFAULT ''::text NOT NULL,
    source_page_id bigint,
    reference_check text DEFAULT 'not_checked'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_id integer,
    retrieved_at timestamp with time zone,
    status text DEFAULT 'auto'::text NOT NULL,
    published boolean DEFAULT false NOT NULL,
    entry_base text DEFAULT 'any'::text NOT NULL,
    total_places integer,
    CONSTRAINT ck_admission_stats_certificate_range CHECK (((score_kind <> 'certificate_average'::text) OR (((passing_score IS NULL) OR ((passing_score >= (3)::numeric) AND (passing_score <= (5)::numeric))) AND ((average_score IS NULL) OR ((average_score >= (3)::numeric) AND (average_score <= (5)::numeric)))))),
    CONSTRAINT ck_admission_stats_counts CHECK (((COALESCE(budget_places, 0) >= 0) AND (COALESCE(paid_places, 0) >= 0) AND (COALESCE(tuition, 0) >= 0))),
    CONSTRAINT ck_admission_stats_entry_base CHECK ((entry_base = ANY (ARRAY['any'::text, 'grade9'::text, 'grade11'::text]))),
    CONSTRAINT ck_admission_stats_form CHECK ((study_form = ANY (ARRAY['full_time'::text, 'part_time'::text, 'mixed'::text]))),
    CONSTRAINT ck_admission_stats_kind CHECK ((score_kind = ANY (ARRAY['exam_sum'::text, 'certificate_average'::text]))),
    CONSTRAINT ck_admission_stats_published_has_source CHECK (((NOT published) OR ((source_id IS NOT NULL) AND (retrieved_at IS NOT NULL)))),
    CONSTRAINT ck_admission_stats_reference CHECK ((reference_check = ANY (ARRAY['not_checked'::text, 'agrees'::text, 'differs'::text]))),
    CONSTRAINT ck_admission_stats_status CHECK ((status = ANY (ARRAY['auto'::text, 'reviewed'::text]))),
    CONSTRAINT ck_admission_stats_total_places CHECK ((total_places >= 0)),
    CONSTRAINT ck_admission_stats_year CHECK (((year >= 2015) AND (year <= 2100)))
);


--
-- Name: admission_stats_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.admission_stats_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: admission_stats_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.admission_stats_id_seq OWNED BY public.admission_stats.id;


--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


--
-- Name: cities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.cities (
    id integer NOT NULL,
    name text NOT NULL,
    name_normalized text NOT NULL,
    region_code text NOT NULL,
    lat double precision NOT NULL,
    lon double precision NOT NULL,
    population integer DEFAULT 0 NOT NULL,
    location public.geography(Point,4326) GENERATED ALWAYS AS ((public.st_setsrid(public.st_makepoint(lon, lat), 4326))::public.geography) STORED
);


--
-- Name: exam_group_subjects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.exam_group_subjects (
    group_id bigint NOT NULL,
    subject_id integer NOT NULL,
    min_score integer,
    CONSTRAINT ck_exam_group_subjects_min CHECK (((min_score IS NULL) OR ((min_score >= 0) AND (min_score <= 100))))
);


--
-- Name: exam_groups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.exam_groups (
    id bigint NOT NULL,
    program_id bigint NOT NULL,
    "position" integer NOT NULL,
    evidence text DEFAULT ''::text NOT NULL,
    source_page_id bigint,
    source_id integer,
    retrieved_at timestamp with time zone,
    status text DEFAULT 'auto'::text NOT NULL,
    published boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_exam_groups_position CHECK (("position" >= 1)),
    CONSTRAINT ck_exam_groups_published_has_source CHECK (((NOT published) OR ((source_id IS NOT NULL) AND (retrieved_at IS NOT NULL)))),
    CONSTRAINT ck_exam_groups_status CHECK ((status = ANY (ARRAY['auto'::text, 'reviewed'::text])))
);


--
-- Name: exam_groups_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.exam_groups_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: exam_groups_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.exam_groups_id_seq OWNED BY public.exam_groups.id;


--
-- Name: extraction_budget; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.extraction_budget (
    id bigint NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    finished_at timestamp with time zone,
    token_limit bigint NOT NULL,
    tokens_spent bigint DEFAULT '0'::bigint NOT NULL,
    pages_extracted integer DEFAULT 0 NOT NULL,
    pages_deferred integer DEFAULT 0 NOT NULL,
    CONSTRAINT ck_budget_tokens CHECK (((token_limit >= 0) AND (tokens_spent >= 0)))
);


--
-- Name: extraction_budget_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.extraction_budget_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: extraction_budget_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.extraction_budget_id_seq OWNED BY public.extraction_budget.id;


--
-- Name: extractions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.extractions (
    id bigint NOT NULL,
    fetch_id bigint NOT NULL,
    budget_id bigint,
    method text NOT NULL,
    model text,
    tokens_in integer DEFAULT 0 NOT NULL,
    tokens_out integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'ok'::text NOT NULL,
    payload json DEFAULT '{}'::json NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_extractions_method CHECK ((method = ANY (ARRAY['table'::text, 'model'::text, 'template'::text]))),
    CONSTRAINT ck_extractions_status CHECK ((status = ANY (ARRAY['ok'::text, 'failed'::text, 'skipped'::text])))
);


--
-- Name: extractions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.extractions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: extractions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.extractions_id_seq OWNED BY public.extractions.id;


--
-- Name: fetches; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fetches (
    id bigint NOT NULL,
    page_id bigint NOT NULL,
    fetched_at timestamp with time zone DEFAULT now() NOT NULL,
    http_status integer,
    fingerprint text,
    size_bytes integer,
    changed boolean DEFAULT false NOT NULL,
    error text
);


--
-- Name: fetches_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.fetches_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: fetches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.fetches_id_seq OWNED BY public.fetches.id;


--
-- Name: fields_of_study; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fields_of_study (
    code text NOT NULL,
    name text NOT NULL,
    source_id integer,
    retrieved_at timestamp with time zone,
    status text DEFAULT 'auto'::text NOT NULL,
    published boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_fields_of_study_published_has_source CHECK (((NOT published) OR ((source_id IS NOT NULL) AND (retrieved_at IS NOT NULL)))),
    CONSTRAINT ck_fields_of_study_status CHECK ((status = ANY (ARRAY['auto'::text, 'reviewed'::text])))
);


--
-- Name: hse_monitoring; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hse_monitoring (
    id bigint NOT NULL,
    year integer NOT NULL,
    basis text NOT NULL,
    source_name text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    group_name text DEFAULT ''::text NOT NULL,
    average_score numeric(5,1) NOT NULL,
    change numeric(5,1),
    admitted integer,
    olympiad_winners integer,
    without_achievements boolean,
    institution_id bigint,
    source_id integer,
    retrieved_at timestamp with time zone,
    CONSTRAINT ck_hse_monitoring_basis CHECK ((basis = ANY (ARRAY['budget'::text, 'paid'::text])))
);


--
-- Name: hse_monitoring_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.hse_monitoring_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: hse_monitoring_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.hse_monitoring_id_seq OWNED BY public.hse_monitoring.id;


--
-- Name: import_rejections; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.import_rejections (
    id bigint NOT NULL,
    run_id bigint NOT NULL,
    record_key text NOT NULL,
    reason text NOT NULL,
    detail text DEFAULT ''::text NOT NULL
);


--
-- Name: import_rejections_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.import_rejections_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: import_rejections_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.import_rejections_id_seq OWNED BY public.import_rejections.id;


--
-- Name: import_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.import_runs (
    id bigint NOT NULL,
    source_id integer NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    finished_at timestamp with time zone,
    status text DEFAULT 'running'::text NOT NULL,
    institutions_added integer DEFAULT 0 NOT NULL,
    institutions_updated integer DEFAULT 0 NOT NULL,
    institutions_deactivated integer DEFAULT 0 NOT NULL,
    institutions_reactivated integer DEFAULT 0 NOT NULL,
    programs_added integer DEFAULT 0 NOT NULL,
    programs_updated integer DEFAULT 0 NOT NULL,
    programs_deactivated integer DEFAULT 0 NOT NULL,
    rejected integer DEFAULT 0 NOT NULL,
    error text,
    CONSTRAINT ck_import_runs_status CHECK ((status = ANY (ARRAY['running'::text, 'succeeded'::text, 'failed'::text])))
);


--
-- Name: import_runs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.import_runs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: import_runs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.import_runs_id_seq OWNED BY public.import_runs.id;


--
-- Name: institution_aliases; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institution_aliases (
    registry_key text NOT NULL,
    institution_id bigint NOT NULL,
    merged_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: institutions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.institutions (
    id bigint NOT NULL,
    registry_key text NOT NULL,
    parent_id bigint,
    name text NOT NULL,
    short_name text DEFAULT ''::text NOT NULL,
    type text NOT NULL,
    review_reason text,
    region_code text,
    city_id integer,
    address text DEFAULT ''::text NOT NULL,
    website text DEFAULT ''::text NOT NULL,
    inn text DEFAULT ''::text NOT NULL,
    ogrn text DEFAULT ''::text NOT NULL,
    kpp text DEFAULT ''::text NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_id integer,
    retrieved_at timestamp with time zone,
    status text DEFAULT 'auto'::text NOT NULL,
    published boolean DEFAULT false NOT NULL,
    lat double precision,
    lon double precision,
    location_source text,
    location_precision text,
    located_at timestamp with time zone,
    CONSTRAINT ck_institutions_lat_lon_pair CHECK (((lat IS NULL) = (lon IS NULL))),
    CONSTRAINT ck_institutions_lat_range CHECK (((lat >= ('-90'::integer)::double precision) AND (lat <= (90)::double precision))),
    CONSTRAINT ck_institutions_lon_range CHECK (((lon >= ('-180'::integer)::double precision) AND (lon <= (180)::double precision))),
    CONSTRAINT ck_institutions_published_has_source CHECK (((NOT published) OR ((source_id IS NOT NULL) AND (retrieved_at IS NOT NULL)))),
    CONSTRAINT ck_institutions_status CHECK ((status = ANY (ARRAY['auto'::text, 'reviewed'::text]))),
    CONSTRAINT ck_institutions_type CHECK ((type = ANY (ARRAY['university'::text, 'branch'::text, 'college'::text, 'technikum'::text, 'unclassified'::text])))
);


--
-- Name: institutions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.institutions_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: institutions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.institutions_id_seq OWNED BY public.institutions.id;


--
-- Name: programs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.programs (
    id bigint NOT NULL,
    institution_id bigint NOT NULL,
    code text NOT NULL,
    level text NOT NULL,
    name text DEFAULT ''::text NOT NULL,
    qualification text DEFAULT ''::text NOT NULL,
    duration text DEFAULT ''::text NOT NULL,
    field_code text,
    accreditation_flag boolean DEFAULT false NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    source_id integer,
    retrieved_at timestamp with time zone,
    status text DEFAULT 'auto'::text NOT NULL,
    published boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_programs_level CHECK ((level = ANY (ARRAY['spo'::text, 'bachelor'::text, 'specialist'::text, 'master'::text, 'postgraduate'::text]))),
    CONSTRAINT ck_programs_published_has_source CHECK (((NOT published) OR ((source_id IS NOT NULL) AND (retrieved_at IS NOT NULL)))),
    CONSTRAINT ck_programs_status CHECK ((status = ANY (ARRAY['auto'::text, 'reviewed'::text])))
);


--
-- Name: programs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.programs_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: programs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.programs_id_seq OWNED BY public.programs.id;


--
-- Name: region_borders; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.region_borders (
    region_code text NOT NULL,
    neighbour_code text NOT NULL,
    CONSTRAINT ck_region_borders_distinct CHECK ((region_code <> neighbour_code))
);


--
-- Name: region_hubs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.region_hubs (
    region_code text NOT NULL,
    hub_code text NOT NULL,
    CONSTRAINT ck_region_hubs_distinct CHECK ((region_code <> hub_code))
);


--
-- Name: regions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.regions (
    code text NOT NULL,
    name text NOT NULL,
    wikidata_id text NOT NULL,
    geonames_id text DEFAULT ''::text NOT NULL,
    is_isolated boolean DEFAULT false NOT NULL
);


--
-- Name: review_queue; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review_queue (
    id bigint NOT NULL,
    entity_type text NOT NULL,
    entity_id bigint NOT NULL,
    reason text NOT NULL,
    detail text DEFAULT ''::text NOT NULL,
    state text DEFAULT 'open'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved_at timestamp with time zone,
    CONSTRAINT ck_review_queue_entity CHECK ((entity_type = ANY (ARRAY['admission_stat'::text, 'exam_group'::text, 'source_page'::text, 'institution'::text]))),
    CONSTRAINT ck_review_queue_state CHECK ((state = ANY (ARRAY['open'::text, 'resolved'::text])))
);


--
-- Name: review_queue_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.review_queue_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_queue_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.review_queue_id_seq OWNED BY public.review_queue.id;


--
-- Name: source_pages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.source_pages (
    id bigint NOT NULL,
    institution_id bigint NOT NULL,
    url text NOT NULL,
    kind text DEFAULT 'other'::text NOT NULL,
    state text DEFAULT 'queued'::text NOT NULL,
    fingerprint text,
    last_checked_at timestamp with time zone,
    failures integer DEFAULT 0 NOT NULL,
    last_error text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ck_source_pages_kind CHECK ((kind = ANY (ARRAY['rules'::text, 'control_figures'::text, 'programmes'::text, 'tuition'::text, 'results'::text, 'exams'::text, 'passing'::text, 'other'::text]))),
    CONSTRAINT ck_source_pages_state CHECK ((state = ANY (ARRAY['queued'::text, 'active'::text, 'blocked_by_site'::text, 'unsafe_address'::text, 'too_large'::text, 'needs_manual_source'::text, 'failed'::text])))
);


--
-- Name: source_pages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.source_pages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: source_pages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.source_pages_id_seq OWNED BY public.source_pages.id;


--
-- Name: sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sources (
    id integer NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    url text DEFAULT ''::text NOT NULL,
    kind text NOT NULL,
    CONSTRAINT ck_sources_kind CHECK ((kind = ANY (ARRAY['registry'::text, 'monitoring'::text, 'aggregator'::text, 'website'::text, 'manual'::text])))
);


--
-- Name: sources_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sources_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sources_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sources_id_seq OWNED BY public.sources.id;


--
-- Name: subjects; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.subjects (
    id integer NOT NULL,
    code text NOT NULL,
    name text NOT NULL
);


--
-- Name: subjects_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.subjects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: subjects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.subjects_id_seq OWNED BY public.subjects.id;


--
-- Name: accredited_groups id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accredited_groups ALTER COLUMN id SET DEFAULT nextval('public.accredited_groups_id_seq'::regclass);


--
-- Name: admission_stat_history id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stat_history ALTER COLUMN id SET DEFAULT nextval('public.admission_stat_history_id_seq'::regclass);


--
-- Name: admission_stats id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stats ALTER COLUMN id SET DEFAULT nextval('public.admission_stats_id_seq'::regclass);


--
-- Name: exam_groups id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_groups ALTER COLUMN id SET DEFAULT nextval('public.exam_groups_id_seq'::regclass);


--
-- Name: extraction_budget id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.extraction_budget ALTER COLUMN id SET DEFAULT nextval('public.extraction_budget_id_seq'::regclass);


--
-- Name: extractions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.extractions ALTER COLUMN id SET DEFAULT nextval('public.extractions_id_seq'::regclass);


--
-- Name: fetches id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fetches ALTER COLUMN id SET DEFAULT nextval('public.fetches_id_seq'::regclass);


--
-- Name: hse_monitoring id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hse_monitoring ALTER COLUMN id SET DEFAULT nextval('public.hse_monitoring_id_seq'::regclass);


--
-- Name: import_rejections id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_rejections ALTER COLUMN id SET DEFAULT nextval('public.import_rejections_id_seq'::regclass);


--
-- Name: import_runs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_runs ALTER COLUMN id SET DEFAULT nextval('public.import_runs_id_seq'::regclass);


--
-- Name: institutions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions ALTER COLUMN id SET DEFAULT nextval('public.institutions_id_seq'::regclass);


--
-- Name: programs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs ALTER COLUMN id SET DEFAULT nextval('public.programs_id_seq'::regclass);


--
-- Name: review_queue id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_queue ALTER COLUMN id SET DEFAULT nextval('public.review_queue_id_seq'::regclass);


--
-- Name: source_pages id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_pages ALTER COLUMN id SET DEFAULT nextval('public.source_pages_id_seq'::regclass);


--
-- Name: sources id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources ALTER COLUMN id SET DEFAULT nextval('public.sources_id_seq'::regclass);


--
-- Name: subjects id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subjects ALTER COLUMN id SET DEFAULT nextval('public.subjects_id_seq'::regclass);


--
-- Name: accredited_groups accredited_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accredited_groups
    ADD CONSTRAINT accredited_groups_pkey PRIMARY KEY (id);


--
-- Name: admission_stat_history admission_stat_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stat_history
    ADD CONSTRAINT admission_stat_history_pkey PRIMARY KEY (id);


--
-- Name: admission_stats admission_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stats
    ADD CONSTRAINT admission_stats_pkey PRIMARY KEY (id);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: cities cities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities
    ADD CONSTRAINT cities_pkey PRIMARY KEY (id);


--
-- Name: exam_group_subjects exam_group_subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_group_subjects
    ADD CONSTRAINT exam_group_subjects_pkey PRIMARY KEY (group_id, subject_id);


--
-- Name: exam_groups exam_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_groups
    ADD CONSTRAINT exam_groups_pkey PRIMARY KEY (id);


--
-- Name: extraction_budget extraction_budget_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.extraction_budget
    ADD CONSTRAINT extraction_budget_pkey PRIMARY KEY (id);


--
-- Name: extractions extractions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.extractions
    ADD CONSTRAINT extractions_pkey PRIMARY KEY (id);


--
-- Name: fetches fetches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fetches
    ADD CONSTRAINT fetches_pkey PRIMARY KEY (id);


--
-- Name: fields_of_study fields_of_study_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fields_of_study
    ADD CONSTRAINT fields_of_study_pkey PRIMARY KEY (code);


--
-- Name: hse_monitoring hse_monitoring_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hse_monitoring
    ADD CONSTRAINT hse_monitoring_pkey PRIMARY KEY (id);


--
-- Name: import_rejections import_rejections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_rejections
    ADD CONSTRAINT import_rejections_pkey PRIMARY KEY (id);


--
-- Name: import_runs import_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_runs
    ADD CONSTRAINT import_runs_pkey PRIMARY KEY (id);


--
-- Name: institution_aliases institution_aliases_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institution_aliases
    ADD CONSTRAINT institution_aliases_pkey PRIMARY KEY (registry_key);


--
-- Name: institutions institutions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_pkey PRIMARY KEY (id);


--
-- Name: institutions institutions_registry_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_registry_key_key UNIQUE (registry_key);


--
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- Name: region_borders region_borders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.region_borders
    ADD CONSTRAINT region_borders_pkey PRIMARY KEY (region_code, neighbour_code);


--
-- Name: region_hubs region_hubs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.region_hubs
    ADD CONSTRAINT region_hubs_pkey PRIMARY KEY (region_code, hub_code);


--
-- Name: regions regions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regions
    ADD CONSTRAINT regions_pkey PRIMARY KEY (code);


--
-- Name: review_queue review_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_queue
    ADD CONSTRAINT review_queue_pkey PRIMARY KEY (id);


--
-- Name: source_pages source_pages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_pages
    ADD CONSTRAINT source_pages_pkey PRIMARY KEY (id);


--
-- Name: sources sources_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources
    ADD CONSTRAINT sources_code_key UNIQUE (code);


--
-- Name: sources sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources
    ADD CONSTRAINT sources_pkey PRIMARY KEY (id);


--
-- Name: subjects subjects_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_code_key UNIQUE (code);


--
-- Name: subjects subjects_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_name_key UNIQUE (name);


--
-- Name: subjects subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_pkey PRIMARY KEY (id);


--
-- Name: accredited_groups uq_accredited_groups_identity; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accredited_groups
    ADD CONSTRAINT uq_accredited_groups_identity UNIQUE (institution_id, code, level);


--
-- Name: admission_stats uq_admission_stats_year; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stats
    ADD CONSTRAINT uq_admission_stats_year UNIQUE (program_id, year, study_form, entry_base);


--
-- Name: exam_groups uq_exam_groups_position; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_groups
    ADD CONSTRAINT uq_exam_groups_position UNIQUE (program_id, "position");


--
-- Name: hse_monitoring uq_hse_monitoring_row; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hse_monitoring
    ADD CONSTRAINT uq_hse_monitoring_row UNIQUE (year, basis, source_name, group_name);


--
-- Name: programs uq_programs_identity; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT uq_programs_identity UNIQUE (institution_id, code, level);


--
-- Name: source_pages uq_source_pages_url; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_pages
    ADD CONSTRAINT uq_source_pages_url UNIQUE (institution_id, url);


--
-- Name: ix_accredited_groups_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_accredited_groups_code ON public.accredited_groups USING btree (code);


--
-- Name: ix_admission_stat_history_stat_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_admission_stat_history_stat_id ON public.admission_stat_history USING btree (stat_id);


--
-- Name: ix_admission_stats_program_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_admission_stats_program_id ON public.admission_stats USING btree (program_id);


--
-- Name: ix_cities_location; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cities_location ON public.cities USING gist (location);


--
-- Name: ix_cities_name_trgm; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cities_name_trgm ON public.cities USING gin (name_normalized public.gin_trgm_ops);


--
-- Name: ix_cities_region_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_cities_region_code ON public.cities USING btree (region_code);


--
-- Name: ix_extractions_fetch_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_extractions_fetch_id ON public.extractions USING btree (fetch_id);


--
-- Name: ix_fetches_page_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_fetches_page_id ON public.fetches USING btree (page_id);


--
-- Name: ix_hse_monitoring_institution_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_hse_monitoring_institution_id ON public.hse_monitoring USING btree (institution_id);


--
-- Name: ix_import_rejections_run_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_import_rejections_run_id ON public.import_rejections USING btree (run_id);


--
-- Name: ix_institution_aliases_institution_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_institution_aliases_institution_id ON public.institution_aliases USING btree (institution_id);


--
-- Name: ix_institutions_city_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_institutions_city_id ON public.institutions USING btree (city_id);


--
-- Name: ix_institutions_parent_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_institutions_parent_id ON public.institutions USING btree (parent_id);


--
-- Name: ix_institutions_region_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_institutions_region_code ON public.institutions USING btree (region_code);


--
-- Name: ix_institutions_review; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_institutions_review ON public.institutions USING btree (review_reason) WHERE (review_reason IS NOT NULL);


--
-- Name: ix_programs_field_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_programs_field_code ON public.programs USING btree (field_code);


--
-- Name: ix_source_pages_state; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_source_pages_state ON public.source_pages USING btree (state);


--
-- Name: uq_review_queue_open; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_review_queue_open ON public.review_queue USING btree (entity_type, entity_id, reason) WHERE (state = 'open'::text);


--
-- Name: accredited_groups accredited_groups_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accredited_groups
    ADD CONSTRAINT accredited_groups_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- Name: accredited_groups accredited_groups_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.accredited_groups
    ADD CONSTRAINT accredited_groups_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: admission_stat_history admission_stat_history_stat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stat_history
    ADD CONSTRAINT admission_stat_history_stat_id_fkey FOREIGN KEY (stat_id) REFERENCES public.admission_stats(id) ON DELETE CASCADE;


--
-- Name: admission_stats admission_stats_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stats
    ADD CONSTRAINT admission_stats_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- Name: admission_stats admission_stats_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stats
    ADD CONSTRAINT admission_stats_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: admission_stats admission_stats_source_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.admission_stats
    ADD CONSTRAINT admission_stats_source_page_id_fkey FOREIGN KEY (source_page_id) REFERENCES public.source_pages(id);


--
-- Name: cities cities_region_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.cities
    ADD CONSTRAINT cities_region_code_fkey FOREIGN KEY (region_code) REFERENCES public.regions(code);


--
-- Name: exam_group_subjects exam_group_subjects_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_group_subjects
    ADD CONSTRAINT exam_group_subjects_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.exam_groups(id) ON DELETE CASCADE;


--
-- Name: exam_group_subjects exam_group_subjects_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_group_subjects
    ADD CONSTRAINT exam_group_subjects_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES public.subjects(id);


--
-- Name: exam_groups exam_groups_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_groups
    ADD CONSTRAINT exam_groups_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- Name: exam_groups exam_groups_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_groups
    ADD CONSTRAINT exam_groups_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: exam_groups exam_groups_source_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.exam_groups
    ADD CONSTRAINT exam_groups_source_page_id_fkey FOREIGN KEY (source_page_id) REFERENCES public.source_pages(id);


--
-- Name: extractions extractions_budget_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.extractions
    ADD CONSTRAINT extractions_budget_id_fkey FOREIGN KEY (budget_id) REFERENCES public.extraction_budget(id);


--
-- Name: extractions extractions_fetch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.extractions
    ADD CONSTRAINT extractions_fetch_id_fkey FOREIGN KEY (fetch_id) REFERENCES public.fetches(id) ON DELETE CASCADE;


--
-- Name: fetches fetches_page_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fetches
    ADD CONSTRAINT fetches_page_id_fkey FOREIGN KEY (page_id) REFERENCES public.source_pages(id) ON DELETE CASCADE;


--
-- Name: fields_of_study fields_of_study_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fields_of_study
    ADD CONSTRAINT fields_of_study_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: hse_monitoring hse_monitoring_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hse_monitoring
    ADD CONSTRAINT hse_monitoring_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE SET NULL;


--
-- Name: hse_monitoring hse_monitoring_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hse_monitoring
    ADD CONSTRAINT hse_monitoring_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: import_rejections import_rejections_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_rejections
    ADD CONSTRAINT import_rejections_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.import_runs(id) ON DELETE CASCADE;


--
-- Name: import_runs import_runs_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.import_runs
    ADD CONSTRAINT import_runs_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: institution_aliases institution_aliases_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institution_aliases
    ADD CONSTRAINT institution_aliases_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- Name: institutions institutions_city_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_city_id_fkey FOREIGN KEY (city_id) REFERENCES public.cities(id);


--
-- Name: institutions institutions_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.institutions(id);


--
-- Name: institutions institutions_region_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_region_code_fkey FOREIGN KEY (region_code) REFERENCES public.regions(code);


--
-- Name: institutions institutions_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.institutions
    ADD CONSTRAINT institutions_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: programs programs_field_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_field_code_fkey FOREIGN KEY (field_code) REFERENCES public.fields_of_study(code);


--
-- Name: programs programs_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- Name: programs programs_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: region_borders region_borders_neighbour_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.region_borders
    ADD CONSTRAINT region_borders_neighbour_code_fkey FOREIGN KEY (neighbour_code) REFERENCES public.regions(code);


--
-- Name: region_borders region_borders_region_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.region_borders
    ADD CONSTRAINT region_borders_region_code_fkey FOREIGN KEY (region_code) REFERENCES public.regions(code);


--
-- Name: region_hubs region_hubs_hub_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.region_hubs
    ADD CONSTRAINT region_hubs_hub_code_fkey FOREIGN KEY (hub_code) REFERENCES public.regions(code);


--
-- Name: region_hubs region_hubs_region_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.region_hubs
    ADD CONSTRAINT region_hubs_region_code_fkey FOREIGN KEY (region_code) REFERENCES public.regions(code);


--
-- Name: source_pages source_pages_institution_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.source_pages
    ADD CONSTRAINT source_pages_institution_id_fkey FOREIGN KEY (institution_id) REFERENCES public.institutions(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


