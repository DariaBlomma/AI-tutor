--
-- PostgreSQL database dump
--

\restrict h1VdvvCuvApe9EtNBWKv2MG6VksIKu4cvB2oeO1ec9jYLwkNmIKlajpdNCAdDpt

-- Dumped from database version 15.20 (Debian 15.20-1.pgdg13+1)
-- Dumped by pg_dump version 15.20 (Debian 15.20-1.pgdg13+1)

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
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: course_tasks; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.course_tasks (
    id bigint NOT NULL,
    course_id bigint NOT NULL,
    task_id bigint NOT NULL,
    "position" integer DEFAULT 0 NOT NULL,
    added_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.course_tasks OWNER TO ai_tutor_user_prod;

--
-- Name: course_tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.course_tasks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.course_tasks_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: course_tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.course_tasks_id_seq OWNED BY public.course_tasks.id;


--
-- Name: courses; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.courses (
    id bigint NOT NULL,
    name character varying(200) NOT NULL,
    teacher_id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone
);


ALTER TABLE public.courses OWNER TO ai_tutor_user_prod;

--
-- Name: courses_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.courses_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.courses_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.courses_id_seq OWNED BY public.courses.id;


--
-- Name: databasechangelog; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.databasechangelog (
    id character varying(255) NOT NULL,
    author character varying(255) NOT NULL,
    filename character varying(255) NOT NULL,
    dateexecuted timestamp without time zone NOT NULL,
    orderexecuted integer NOT NULL,
    exectype character varying(10) NOT NULL,
    md5sum character varying(35),
    description character varying(255),
    comments character varying(255),
    tag character varying(255),
    liquibase character varying(20),
    contexts character varying(255),
    labels character varying(255),
    deployment_id character varying(10)
);


ALTER TABLE public.databasechangelog OWNER TO ai_tutor_user_prod;

--
-- Name: databasechangeloglock; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.databasechangeloglock (
    id integer NOT NULL,
    locked boolean NOT NULL,
    lockgranted timestamp without time zone,
    lockedby character varying(255)
);


ALTER TABLE public.databasechangeloglock OWNER TO ai_tutor_user_prod;

--
-- Name: exam_mechanics; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.exam_mechanics (
    id bigint NOT NULL,
    mechanic_key character varying(64) NOT NULL,
    exam_type character varying(30) NOT NULL,
    exam_year integer NOT NULL,
    exam_task_number character varying(16) NOT NULL,
    name character varying(200) NOT NULL,
    mechanic character varying(30) DEFAULT 'GAP_FILL'::character varying NOT NULL,
    format_version integer NOT NULL,
    scoring_model character varying(40) NOT NULL,
    format_rules jsonb NOT NULL,
    scoring jsonb NOT NULL,
    valid_from_year integer NOT NULL,
    valid_to_year integer,
    status character varying(16) DEFAULT 'ACTIVE'::character varying NOT NULL,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_em_exam_type CHECK (((exam_type)::text = ANY ((ARRAY['NONE'::character varying, 'EGE'::character varying, 'OGE'::character varying])::text[]))),
    CONSTRAINT chk_em_mechanic CHECK (((mechanic)::text = ANY ((ARRAY['WORD_FORMATION'::character varying, 'GAP_FILL'::character varying, 'TFNS'::character varying, 'MATCHING'::character varying])::text[]))),
    CONSTRAINT chk_em_status CHECK (((status)::text = ANY ((ARRAY['ACTIVE'::character varying, 'ARCHIVED'::character varying])::text[])))
);


ALTER TABLE public.exam_mechanics OWNER TO ai_tutor_user_prod;

--
-- Name: exam_mechanics_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.exam_mechanics_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.exam_mechanics_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: exam_mechanics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.exam_mechanics_id_seq OWNED BY public.exam_mechanics.id;


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.password_reset_tokens (
    id bigint NOT NULL,
    token character varying(255) NOT NULL,
    user_id bigint NOT NULL,
    expires_at timestamp with time zone NOT NULL
);


ALTER TABLE public.password_reset_tokens OWNER TO ai_tutor_user_prod;

--
-- Name: password_reset_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.password_reset_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.password_reset_tokens_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: password_reset_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.password_reset_tokens_id_seq OWNED BY public.password_reset_tokens.id;


--
-- Name: refresh_tokens; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.refresh_tokens (
    id bigint NOT NULL,
    token uuid NOT NULL,
    user_id bigint NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    revoked boolean DEFAULT false NOT NULL
);


ALTER TABLE public.refresh_tokens OWNER TO ai_tutor_user_prod;

--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.refresh_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.refresh_tokens_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.refresh_tokens_id_seq OWNED BY public.refresh_tokens.id;


--
-- Name: student_profiles; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.student_profiles (
    id bigint NOT NULL,
    user_id bigint NOT NULL,
    teacher_id bigint NOT NULL,
    class character varying(50),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.student_profiles OWNER TO ai_tutor_user_prod;

--
-- Name: student_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.student_profiles_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.student_profiles_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: student_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.student_profiles_id_seq OWNED BY public.student_profiles.id;


--
-- Name: student_work; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.student_work (
    id bigint NOT NULL,
    student_id bigint NOT NULL,
    task_id bigint NOT NULL,
    status character varying(20) DEFAULT 'ASSIGNED'::character varying NOT NULL,
    deadline timestamp with time zone,
    started_at timestamp with time zone,
    created_at timestamp with time zone,
    completed_at timestamp with time zone,
    first_try_correct integer DEFAULT 0,
    correct_after_hints integer DEFAULT 0,
    total_hints_given integer DEFAULT 0,
    teacher_report text,
    deleted_at timestamp with time zone,
    CONSTRAINT student_work_status_check CHECK (((status)::text = ANY ((ARRAY['ASSIGNED'::character varying, 'IN_PROGRESS'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying, 'PENDING_REVIEW'::character varying, 'NEEDS_REVISION'::character varying])::text[])))
);


ALTER TABLE public.student_work OWNER TO ai_tutor_user_prod;

--
-- Name: student_work_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.student_work_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.student_work_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: student_work_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.student_work_id_seq OWNED BY public.student_work.id;


--
-- Name: student_work_item_progress; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.student_work_item_progress (
    id bigint NOT NULL,
    student_work_id bigint NOT NULL,
    task_item_id bigint NOT NULL,
    status character varying(20) DEFAULT 'NOT_STARTED'::character varying NOT NULL,
    answer_attempts integer DEFAULT 0,
    hints_given integer DEFAULT 0,
    first_try_correct boolean DEFAULT false NOT NULL,
    student_answer character varying(100),
    solved_at timestamp with time zone,
    CONSTRAINT student_work_item_progress_status_check CHECK (((status)::text = ANY ((ARRAY['NOT_STARTED'::character varying, 'IN_PROGRESS'::character varying, 'SOLVED'::character varying, 'FAILED'::character varying])::text[])))
);


ALTER TABLE public.student_work_item_progress OWNER TO ai_tutor_user_prod;

--
-- Name: student_work_item_progress_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.student_work_item_progress_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.student_work_item_progress_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: student_work_item_progress_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.student_work_item_progress_id_seq OWNED BY public.student_work_item_progress.id;


--
-- Name: task_items; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.task_items (
    id bigint NOT NULL,
    task_id bigint NOT NULL,
    prompt text,
    correct_answer character varying(200),
    data jsonb,
    "position" integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.task_items OWNER TO ai_tutor_user_prod;

--
-- Name: task_items_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.task_items_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.task_items_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: task_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.task_items_id_seq OWNED BY public.task_items.id;


--
-- Name: task_levels; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.task_levels (
    task_id bigint NOT NULL,
    level character varying(4) NOT NULL,
    CONSTRAINT chk_tl_level CHECK (((level)::text = ANY ((ARRAY['A1'::character varying, 'A2'::character varying, 'B1'::character varying, 'B2'::character varying, 'C1'::character varying])::text[])))
);


ALTER TABLE public.task_levels OWNER TO ai_tutor_user_prod;

--
-- Name: task_public_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.task_public_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.task_public_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: task_task_types; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.task_task_types (
    task_id bigint NOT NULL,
    task_type_id bigint NOT NULL
);


ALTER TABLE public.task_task_types OWNER TO ai_tutor_user_prod;

--
-- Name: task_topics; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.task_topics (
    task_id bigint NOT NULL,
    topic_id bigint NOT NULL
);


ALTER TABLE public.task_topics OWNER TO ai_tutor_user_prod;

--
-- Name: task_types; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.task_types (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    instruction character varying(1000),
    is_active boolean DEFAULT true,
    deleted_at timestamp with time zone
);


ALTER TABLE public.task_types OWNER TO ai_tutor_user_prod;

--
-- Name: task_types_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.task_types_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.task_types_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: task_types_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.task_types_id_seq OWNED BY public.task_types.id;


--
-- Name: tasks; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.tasks (
    id bigint NOT NULL,
    public_id character varying(20) NOT NULL,
    name character varying(200),
    preview_text text,
    instruction character varying(1000),
    deleted_at timestamp with time zone,
    is_mixed boolean DEFAULT false,
    context jsonb,
    exam_type character varying(30) DEFAULT 'NONE'::character varying NOT NULL,
    mechanic character varying(30) DEFAULT 'GAP_FILL'::character varying NOT NULL,
    is_primary boolean DEFAULT true NOT NULL,
    parent_task_id bigint,
    exam_mechanic_id bigint,
    exam_task_number character varying(16),
    scoring_model character varying(40),
    format_version integer,
    created_by bigint NOT NULL,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_tasks_exam_type CHECK (((exam_type)::text = ANY ((ARRAY['NONE'::character varying, 'EGE'::character varying, 'OGE'::character varying])::text[]))),
    CONSTRAINT chk_tasks_mechanic CHECK (((mechanic)::text = ANY ((ARRAY['WORD_FORMATION'::character varying, 'GAP_FILL'::character varying, 'TFNS'::character varying, 'MATCHING'::character varying])::text[])))
);


ALTER TABLE public.tasks OWNER TO ai_tutor_user_prod;

--
-- Name: tasks_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.tasks_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.tasks_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: tasks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.tasks_id_seq OWNED BY public.tasks.id;


--
-- Name: topics; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.topics (
    id bigint NOT NULL,
    name character varying(100) NOT NULL,
    deleted_at timestamp with time zone
);


ALTER TABLE public.topics OWNER TO ai_tutor_user_prod;

--
-- Name: topics_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.topics_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.topics_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: topics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.topics_id_seq OWNED BY public.topics.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE TABLE public.users (
    id bigint NOT NULL,
    user_name character varying(200) NOT NULL,
    password character varying(255) NOT NULL,
    email character varying(200) NOT NULL,
    first_name character varying(200),
    last_name character varying(200),
    role character varying(20) DEFAULT 'STUDENT'::character varying NOT NULL,
    teacher_code character varying(50),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_users_role CHECK (((role)::text = ANY ((ARRAY['STUDENT'::character varying, 'TEACHER'::character varying, 'ADMIN'::character varying])::text[])))
);


ALTER TABLE public.users OWNER TO ai_tutor_user_prod;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: ai_tutor_user_prod
--

CREATE SEQUENCE public.users_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER TABLE public.users_id_seq OWNER TO ai_tutor_user_prod;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: ai_tutor_user_prod
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: course_tasks id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.course_tasks ALTER COLUMN id SET DEFAULT nextval('public.course_tasks_id_seq'::regclass);


--
-- Name: courses id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.courses ALTER COLUMN id SET DEFAULT nextval('public.courses_id_seq'::regclass);


--
-- Name: exam_mechanics id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.exam_mechanics ALTER COLUMN id SET DEFAULT nextval('public.exam_mechanics_id_seq'::regclass);


--
-- Name: password_reset_tokens id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.password_reset_tokens ALTER COLUMN id SET DEFAULT nextval('public.password_reset_tokens_id_seq'::regclass);


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('public.refresh_tokens_id_seq'::regclass);


--
-- Name: student_profiles id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_profiles ALTER COLUMN id SET DEFAULT nextval('public.student_profiles_id_seq'::regclass);


--
-- Name: student_work id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work ALTER COLUMN id SET DEFAULT nextval('public.student_work_id_seq'::regclass);


--
-- Name: student_work_item_progress id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work_item_progress ALTER COLUMN id SET DEFAULT nextval('public.student_work_item_progress_id_seq'::regclass);


--
-- Name: task_items id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_items ALTER COLUMN id SET DEFAULT nextval('public.task_items_id_seq'::regclass);


--
-- Name: task_types id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_types ALTER COLUMN id SET DEFAULT nextval('public.task_types_id_seq'::regclass);


--
-- Name: tasks id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.tasks ALTER COLUMN id SET DEFAULT nextval('public.tasks_id_seq'::regclass);


--
-- Name: topics id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.topics ALTER COLUMN id SET DEFAULT nextval('public.topics_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: course_tasks; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.course_tasks (id, course_id, task_id, "position", added_at) FROM stdin;
\.


--
-- Data for Name: courses; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.courses (id, name, teacher_id, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Data for Name: databasechangelog; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.databasechangelog (id, author, filename, dateexecuted, orderexecuted, exectype, md5sum, description, comments, tag, liquibase, contexts, labels, deployment_id) FROM stdin;
enable-pg-trgm	aitutor	db/changelog/changes/enable-pg-trgm.sql	2026-12-19 18:50:44.399021	1	EXECUTED	9:c84d46d4c4c4ac2e0694e5cb255bfeaf	sql	Расширение для поиска по подстроке (trigrams). Нужно для idx_task_items_prompt_trgm.	\N	5.0.3	\N	\N	7706240628
001-create-users-table	aitutor	db/changelog/changes/001-create-users-table.sql	2026-12-19 18:50:44.465556	2	EXECUTED	9:aebfea6cd6ee1b0eb4b01ef7ac67c34a	sql	Таблица пользователей (аутентификация и базовые данные)	\N	5.0.3	\N	\N	7706240628
002-create-student-profiles-table	aitutor	db/changelog/changes/002-create-student-profiles-table.sql	2026-12-19 18:50:44.494289	3	EXECUTED	9:c3c1a3855020a4951553b0c4a3ee990c	sql	Профили учеников (привязка к учителю, класс)	\N	5.0.3	\N	\N	7706240628
003-create-topics-table	aitutor	db/changelog/changes/003-create-topics-table.sql	2026-12-19 18:50:44.509132	4	EXECUTED	9:ef45ed3a69f68bffbea9646ce22c8959	sql	Независимый справочник тем	\N	5.0.3	\N	\N	7706240628
003a-topics-unique-name-index	aitutor	db/changelog/changes/003-create-topics-table.sql	2026-12-19 18:50:44.522158	5	EXECUTED	9:99ea4342a0f024b0c3014ceeb92546f3	sql	Частичный уникальный индекс: имя уникально только среди неудалённых тем (soft-delete)	\N	5.0.3	\N	\N	7706240628
004-create-exam-mechanics-table	aitutor	db/changelog/changes/004-create-exam-mechanics-table.sql	2026-12-19 18:50:44.567266	6	EXECUTED	9:eaf931306f7e5ae114e2ce550c61fff1	sql		\N	5.0.3	\N	\N	7706240628
005-create-tasks-table	aitutor	db/changelog/changes/005-create-tasks-table.sql	2026-12-19 18:50:44.628468	7	EXECUTED	9:f08fda841fe62590289502775d9cf4f1	sql	Контейнер задания (то, что назначается ученику) + экзаменационная модель.	\N	5.0.3	\N	\N	7706240628
006-create-task-items-table	aitutor	db/changelog/changes/006-create-task-items-table.sql	2026-12-19 18:50:44.670481	8	EXECUTED	9:772ee658147770baf2c399b6fb16f0cb	sql	Пункты задания. Единая таблица на все форматы (кроме устной/письменной частей).	\N	5.0.3	\N	\N	7706240628
007-create-student-work-table	aitutor	db/changelog/changes/007-create-student-work-table.sql	2026-12-19 18:50:44.718278	9	EXECUTED	9:a32b5b12231ccc209d855852414e86ae	sql	Факт назначения задания ученику (статус, дедлайн, общая статистика)	\N	5.0.3	\N	\N	7706240628
008-create-student-work-item-progress-table	aitutor	db/changelog/changes/008-create-student-work-item-progress-table.sql	2026-12-19 18:50:44.751582	10	EXECUTED	9:b84d4398b49b0cbe1fb46e843891aaab	sql	Детальный прогресс ученика по каждому пункту задания	\N	5.0.3	\N	\N	7706240628
009-create-courses-table	aitutor	db/changelog/changes/009-create-courses-table.sql	2026-12-19 18:50:44.76849	11	EXECUTED	9:2dab40fb50078f931435dd86db676449	sql	Таблица курсов учителя (Spotlight 6, ЕГЭ 2026 и т.д.)	\N	5.0.3	\N	\N	7706240628
010-create-course-tasks-table	aitutor	db/changelog/changes/010-create-course-tasks-table.sql	2026-12-19 18:50:44.791267	12	EXECUTED	9:59f078ecd4e874f3fce66c3100fb5e78	sql	Связующая таблица для связи курсов и заданий (Many-to-Many), position — порядок задания в курсе	\N	5.0.3	\N	\N	7706240628
011-create-refresh-tokens-table	daria	db/changelog/changes/011-create-refresh-tokens-table.sql	2026-12-19 18:50:44.808237	13	EXECUTED	9:3457e7f7ce4203c3bc9284c0bbce1e7f	sql		\N	5.0.3	\N	\N	7706240628
011-create-refresh-tokens-table-add-indexes	daria	db/changelog/changes/011-create-refresh-tokens-table.sql	2026-12-19 18:50:44.824477	14	EXECUTED	9:b1c2ead7a98ff517d72aef9985aa9e20	sql		\N	5.0.3	\N	\N	7706240628
012-create-password-reset-tokens-table	aitutor	db/changelog/changes/012-create-password-reset-tokens-table.sql	2026-12-19 18:50:44.83978	15	EXECUTED	9:8827363cd1d1755cda9a50519a9ba356	sql		\N	5.0.3	\N	\N	7706240628
012-create-password-reset-tokens-table-add-indexes	aitutor	db/changelog/changes/012-create-password-reset-tokens-table.sql	2026-12-19 18:50:44.853078	16	EXECUTED	9:d4e9797af099d9d2a31eccf3c2e124e9	sql		\N	5.0.3	\N	\N	7706240628
013-create-task-types-table	aitutor	db/changelog/changes/013-create-task-types-table.sql	2026-12-19 18:50:44.871574	17	EXECUTED	9:aa384f2c638d9a1c6d50e2ba387aee6b	sql	Справочник типов заданий (многие ко многим через task_task_types)	\N	5.0.3	\N	\N	7706240628
014-create-task-topics-link-table	aitutor	db/changelog/changes/014-create-task-topics-link-table.sql	2026-12-19 18:50:44.886682	18	EXECUTED	9:44fe3609187bb056a4b26a7d8518c360	sql	Связка заданий и тем (многие ко многим)	\N	5.0.3	\N	\N	7706240628
015-create-task-task-types-link-table	aitutor	db/changelog/changes/015-create-task-task-types-link-table.sql	2026-12-19 18:50:44.899074	19	EXECUTED	9:fde53ecf6d101baffa20ded56f29bca9	sql	Связка заданий и типов заданий (многие ко многим)	\N	5.0.3	\N	\N	7706240628
016-task-levels-many	aitutor	db/changelog/changes/016-task-levels-many.sql	2026-12-19 18:50:44.91317	20	EXECUTED	9:e1d5b8de9579881e99f36a428be29e55	sql	Уровень CEFR — множественный (связующая таблица, аналог task_topics).	\N	5.0.3	\N	\N	7706240628
017-seed-exam-mechanics-2027	aitutor	db/changelog/changes/017-seed-exam-mechanics-2027.sql	2026-12-19 18:50:44.934535	21	EXECUTED	9:bee663ab1295ec88ea6f64b95420f7bb	sql		\N	5.0.3	\N	\N	7706240628
\.


--
-- Data for Name: databasechangeloglock; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.databasechangeloglock (id, locked, lockgranted, lockedby) FROM stdin;
1	f	\N	\N
\.


--
-- Data for Name: exam_mechanics; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.exam_mechanics (id, mechanic_key, exam_type, exam_year, exam_task_number, name, mechanic, format_version, scoring_model, format_rules, scoring, valid_from_year, valid_to_year, status, deleted_at, created_at, updated_at) FROM stdin;
1	EGE_LISTENING_MATCHING	EGE	2027	1	1. Аудирование	MATCHING	1	deduction	{"items": {"count": 7}, "answer": {"type": "enum", "pairs": 6, "range": ["A", "F"], "example": "1A 2B 3C 4D 5E 6F", "letterOnce": true}, "layout": "matching"}	{"floor": 0, "model": "deduction", "maxScore": 2, "perError": 1, "expectedAnswers": 6}	2027	\N	ACTIVE	\N	2026-12-19 18:50:44.916598+00	2026-12-19 18:50:44.916598+00
2	EGE_GRAMMAR	EGE	2027	19-24	19-24. Грамматика	GAP_FILL	1	per_correct	{"items": {"count": 6}, "answer": {"type": "text"}, "layout": "per_item"}	{"model": "per_correct", "expectedAnswers": 6, "pointsPerCorrect": 1}	2027	\N	ACTIVE	\N	2026-12-19 18:50:44.916598+00	2026-12-19 18:50:44.916598+00
3	EGE_WORD_FORMATION	EGE	2027	25-29	25-29. Словообразование	WORD_FORMATION	1	per_correct	{"items": {"count": 5}, "answer": {"type": "text"}, "layout": "per_item"}	{"model": "per_correct", "expectedAnswers": 5, "pointsPerCorrect": 1}	2027	\N	ACTIVE	\N	2026-12-19 18:50:44.916598+00	2026-12-19 18:50:44.916598+00
4	OGE_GRAMMAR	OGE	2027	20-28	20-28. Грамматика	GAP_FILL	1	per_correct	{"items": {"count": 9}, "answer": {"type": "text"}, "layout": "per_item"}	{"model": "per_correct", "expectedAnswers": 9, "pointsPerCorrect": 1}	2027	\N	ACTIVE	\N	2026-12-19 18:50:44.916598+00	2026-12-19 18:50:44.916598+00
5	OGE_WORD_FORMATION	OGE	2027	29-34	29-34. Словообразование	WORD_FORMATION	1	per_correct	{"items": {"count": 6}, "answer": {"type": "text"}, "layout": "per_item"}	{"model": "per_correct", "expectedAnswers": 6, "pointsPerCorrect": 1}	2027	\N	ACTIVE	\N	2026-12-19 18:50:44.916598+00	2026-12-19 18:50:44.916598+00
6	OGE_READING_TFNS	OGE	2027	13-19	13-19. Чтение (True/False/Not stated)	TFNS	1	per_correct	{"items": {"count": 7}, "answer": {"type": "enum", "values": ["1", "2", "3"]}, "layout": "per_item"}	{"model": "per_correct", "expectedAnswers": 7, "pointsPerCorrect": 1}	2027	\N	ACTIVE	\N	2026-12-19 18:50:44.916598+00	2026-12-19 18:50:44.916598+00
\.


--
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.password_reset_tokens (id, token, user_id, expires_at) FROM stdin;
\.


--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.refresh_tokens (id, token, user_id, expires_at, revoked) FROM stdin;
\.


--
-- Data for Name: student_profiles; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.student_profiles (id, user_id, teacher_id, class, created_at) FROM stdin;
\.


--
-- Data for Name: student_work; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.student_work (id, student_id, task_id, status, deadline, started_at, created_at, completed_at, first_try_correct, correct_after_hints, total_hints_given, teacher_report, deleted_at) FROM stdin;
\.


--
-- Data for Name: student_work_item_progress; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.student_work_item_progress (id, student_work_id, task_item_id, status, answer_attempts, hints_given, first_try_correct, student_answer, solved_at) FROM stdin;
\.


--
-- Data for Name: task_items; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.task_items (id, task_id, prompt, correct_answer, data, "position") FROM stdin;
\.


--
-- Data for Name: task_levels; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.task_levels (task_id, level) FROM stdin;
\.


--
-- Data for Name: task_task_types; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.task_task_types (task_id, task_type_id) FROM stdin;
\.


--
-- Data for Name: task_topics; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.task_topics (task_id, topic_id) FROM stdin;
\.


--
-- Data for Name: task_types; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.task_types (id, name, description, instruction, is_active, deleted_at) FROM stdin;
\.


--
-- Data for Name: tasks; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.tasks (id, public_id, name, preview_text, instruction, deleted_at, is_mixed, context, exam_type, mechanic, is_primary, parent_task_id, exam_mechanic_id, exam_task_number, scoring_model, format_version, created_by, created_at) FROM stdin;
\.


--
-- Data for Name: topics; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.topics (id, name, deleted_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: ai_tutor_user_prod
--

COPY public.users (id, user_name, password, email, first_name, last_name, role, teacher_code, created_at, updated_at, deleted_at) FROM stdin;
\.


--
-- Name: course_tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.course_tasks_id_seq', 1, false);


--
-- Name: courses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.courses_id_seq', 1, false);


--
-- Name: exam_mechanics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.exam_mechanics_id_seq', 6, true);


--
-- Name: password_reset_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.password_reset_tokens_id_seq', 1, false);


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.refresh_tokens_id_seq', 1, false);


--
-- Name: student_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.student_profiles_id_seq', 1, false);


--
-- Name: student_work_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.student_work_id_seq', 1, false);


--
-- Name: student_work_item_progress_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.student_work_item_progress_id_seq', 1, false);


--
-- Name: task_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.task_items_id_seq', 1, false);


--
-- Name: task_public_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.task_public_id_seq', 1, false);


--
-- Name: task_types_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.task_types_id_seq', 1, false);


--
-- Name: tasks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.tasks_id_seq', 1, false);


--
-- Name: topics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.topics_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: ai_tutor_user_prod
--

SELECT pg_catalog.setval('public.users_id_seq', 1, false);


--
-- Name: course_tasks course_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.course_tasks
    ADD CONSTRAINT course_tasks_pkey PRIMARY KEY (id);


--
-- Name: courses courses_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT courses_pkey PRIMARY KEY (id);


--
-- Name: databasechangeloglock databasechangeloglock_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.databasechangeloglock
    ADD CONSTRAINT databasechangeloglock_pkey PRIMARY KEY (id);


--
-- Name: exam_mechanics exam_mechanics_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.exam_mechanics
    ADD CONSTRAINT exam_mechanics_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_token_key; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_token_key UNIQUE (token);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_key; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_key UNIQUE (token);


--
-- Name: student_profiles student_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_profiles
    ADD CONSTRAINT student_profiles_pkey PRIMARY KEY (id);


--
-- Name: student_profiles student_profiles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_profiles
    ADD CONSTRAINT student_profiles_user_id_key UNIQUE (user_id);


--
-- Name: student_work_item_progress student_work_item_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work_item_progress
    ADD CONSTRAINT student_work_item_progress_pkey PRIMARY KEY (id);


--
-- Name: student_work student_work_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work
    ADD CONSTRAINT student_work_pkey PRIMARY KEY (id);


--
-- Name: task_items task_items_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_items
    ADD CONSTRAINT task_items_pkey PRIMARY KEY (id);


--
-- Name: task_levels task_levels_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_levels
    ADD CONSTRAINT task_levels_pkey PRIMARY KEY (task_id, level);


--
-- Name: task_task_types task_task_types_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_task_types
    ADD CONSTRAINT task_task_types_pkey PRIMARY KEY (task_id, task_type_id);


--
-- Name: task_topics task_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_topics
    ADD CONSTRAINT task_topics_pkey PRIMARY KEY (task_id, topic_id);


--
-- Name: task_types task_types_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_types
    ADD CONSTRAINT task_types_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);


--
-- Name: tasks tasks_public_id_key; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_public_id_key UNIQUE (public_id);


--
-- Name: topics topics_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.topics
    ADD CONSTRAINT topics_pkey PRIMARY KEY (id);


--
-- Name: course_tasks uq_course_task; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.course_tasks
    ADD CONSTRAINT uq_course_task UNIQUE (course_id, task_id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_teacher_code_key; Type: CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_teacher_code_key UNIQUE (teacher_code);


--
-- Name: idx_course_tasks_task; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_course_tasks_task ON public.course_tasks USING btree (task_id);


--
-- Name: idx_courses_teacher; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_courses_teacher ON public.courses USING btree (teacher_id);


--
-- Name: idx_exam_mechanics_key_from_year; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_exam_mechanics_key_from_year ON public.exam_mechanics USING btree (mechanic_key, valid_from_year);


--
-- Name: idx_exam_mechanics_type_year_status; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_exam_mechanics_type_year_status ON public.exam_mechanics USING btree (exam_type, exam_year, status);


--
-- Name: idx_password_reset_tokens_token; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_password_reset_tokens_token ON public.password_reset_tokens USING btree (token);


--
-- Name: idx_password_reset_tokens_user_id; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_password_reset_tokens_user_id ON public.password_reset_tokens USING btree (user_id);


--
-- Name: idx_progress_work; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_progress_work ON public.student_work_item_progress USING btree (student_work_id);


--
-- Name: idx_refresh_tokens_expires_at; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_refresh_tokens_expires_at ON public.refresh_tokens USING btree (expires_at);


--
-- Name: idx_refresh_tokens_token; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_refresh_tokens_token ON public.refresh_tokens USING btree (token);


--
-- Name: idx_refresh_tokens_user_id; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_refresh_tokens_user_id ON public.refresh_tokens USING btree (user_id);


--
-- Name: idx_student_profiles_teacher; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_student_profiles_teacher ON public.student_profiles USING btree (teacher_id);


--
-- Name: idx_student_work_status; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_student_work_status ON public.student_work USING btree (status);


--
-- Name: idx_student_work_student; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_student_work_student ON public.student_work USING btree (student_id);


--
-- Name: idx_task_items_prompt_trgm; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_task_items_prompt_trgm ON public.task_items USING gin (prompt public.gin_trgm_ops);


--
-- Name: idx_task_items_task_position; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_task_items_task_position ON public.task_items USING btree (task_id, "position");


--
-- Name: idx_tasks_exam_mechanic; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_tasks_exam_mechanic ON public.tasks USING btree (exam_mechanic_id);


--
-- Name: idx_tasks_exam_type; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_tasks_exam_type ON public.tasks USING btree (exam_type);


--
-- Name: idx_tasks_is_primary; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_tasks_is_primary ON public.tasks USING btree (is_primary);


--
-- Name: idx_tasks_parent; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE INDEX idx_tasks_parent ON public.tasks USING btree (parent_task_id);


--
-- Name: uq_course_tasks_course_position; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_course_tasks_course_position ON public.course_tasks USING btree (course_id, "position");


--
-- Name: uq_exam_mechanics_key_year; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_exam_mechanics_key_year ON public.exam_mechanics USING btree (mechanic_key, exam_year);


--
-- Name: uq_student_work_active_task; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_student_work_active_task ON public.student_work USING btree (student_id, task_id) WHERE ((deleted_at IS NULL) AND ((status)::text = ANY ((ARRAY['ASSIGNED'::character varying, 'IN_PROGRESS'::character varying])::text[])));


--
-- Name: uq_task_types_name_active; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_task_types_name_active ON public.task_types USING btree (lower((name)::text)) WHERE (deleted_at IS NULL);


--
-- Name: uq_topics_name_active; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_topics_name_active ON public.topics USING btree (lower((name)::text)) WHERE (deleted_at IS NULL);


--
-- Name: uq_users_email_active; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_users_email_active ON public.users USING btree (lower((email)::text)) WHERE (deleted_at IS NULL);


--
-- Name: uq_users_user_name_active; Type: INDEX; Schema: public; Owner: ai_tutor_user_prod
--

CREATE UNIQUE INDEX uq_users_user_name_active ON public.users USING btree (lower((user_name)::text)) WHERE (deleted_at IS NULL);


--
-- Name: courses fk_course_teacher; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.courses
    ADD CONSTRAINT fk_course_teacher FOREIGN KEY (teacher_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: course_tasks fk_ct_course; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.course_tasks
    ADD CONSTRAINT fk_ct_course FOREIGN KEY (course_id) REFERENCES public.courses(id) ON DELETE CASCADE;


--
-- Name: course_tasks fk_ct_task; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.course_tasks
    ADD CONSTRAINT fk_ct_task FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: password_reset_tokens fk_password_reset_token_user; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT fk_password_reset_token_user FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: student_work_item_progress fk_progress_item; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work_item_progress
    ADD CONSTRAINT fk_progress_item FOREIGN KEY (task_item_id) REFERENCES public.task_items(id) ON DELETE RESTRICT;


--
-- Name: student_work_item_progress fk_progress_work; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work_item_progress
    ADD CONSTRAINT fk_progress_work FOREIGN KEY (student_work_id) REFERENCES public.student_work(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens fk_refresh_token_user; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.refresh_tokens
    ADD CONSTRAINT fk_refresh_token_user FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: student_profiles fk_student_teacher; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_profiles
    ADD CONSTRAINT fk_student_teacher FOREIGN KEY (teacher_id) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: student_profiles fk_student_user; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_profiles
    ADD CONSTRAINT fk_student_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: tasks fk_task_teacher; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT fk_task_teacher FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE RESTRICT;


--
-- Name: tasks fk_tasks_exam_mechanic; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT fk_tasks_exam_mechanic FOREIGN KEY (exam_mechanic_id) REFERENCES public.exam_mechanics(id);


--
-- Name: tasks fk_tasks_parent; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT fk_tasks_parent FOREIGN KEY (parent_task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_items fk_ti_task; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_items
    ADD CONSTRAINT fk_ti_task FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_levels fk_tl_task; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_levels
    ADD CONSTRAINT fk_tl_task FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_topics fk_tt_task; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_topics
    ADD CONSTRAINT fk_tt_task FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_topics fk_tt_topic; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_topics
    ADD CONSTRAINT fk_tt_topic FOREIGN KEY (topic_id) REFERENCES public.topics(id) ON DELETE CASCADE;


--
-- Name: task_task_types fk_ttt_task; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_task_types
    ADD CONSTRAINT fk_ttt_task FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;


--
-- Name: task_task_types fk_ttt_type; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.task_task_types
    ADD CONSTRAINT fk_ttt_type FOREIGN KEY (task_type_id) REFERENCES public.task_types(id) ON DELETE CASCADE;


--
-- Name: student_work fk_work_student; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work
    ADD CONSTRAINT fk_work_student FOREIGN KEY (student_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: student_work fk_work_task; Type: FK CONSTRAINT; Schema: public; Owner: ai_tutor_user_prod
--

ALTER TABLE ONLY public.student_work
    ADD CONSTRAINT fk_work_task FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict h1VdvvCuvApe9EtNBWKv2MG6VksIKu4cvB2oeO1ec9jYLwkNmIKlajpdNCAdDpt

