--
-- PostgreSQL database dump
--

\restrict JT41q9p0zRn2bYCAGcrspeqMbge9TLnN5DN0Fi1uUHr0eHkfF19OJpZrv7RAxrj

-- Dumped from database version 16.3 (Debian 16.3-1.pgdg120+1)
-- Dumped by pg_dump version 17.6

-- Started on 2026-11-27 19:17:49

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 1043 (class 1247 OID 528038)
-- Name: AccessAction; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."AccessAction" AS ENUM (
    'GRANT',
    'REVOKE'
);


ALTER TYPE public."AccessAction" OWNER TO grc_dbuser;

--
-- TOC entry 1040 (class 1247 OID 528029)
-- Name: AccessProfile; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."AccessProfile" AS ENUM (
    'LIMITED',
    'NORMAL',
    'MANAGER',
    'ADMIN'
);


ALTER TYPE public."AccessProfile" OWNER TO grc_dbuser;

--
-- TOC entry 887 (class 1247 OID 526986)
-- Name: AssetClassification; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."AssetClassification" AS ENUM (
    'PUBLIC',
    'INTERNAL',
    'CONFIDENTIAL',
    'RESTRICTED'
);


ALTER TYPE public."AssetClassification" OWNER TO grc_dbuser;

--
-- TOC entry 890 (class 1247 OID 526996)
-- Name: AssetStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."AssetStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'DECOMMISSIONED',
    'UNDER_REVIEW'
);


ALTER TYPE public."AssetStatus" OWNER TO grc_dbuser;

--
-- TOC entry 884 (class 1247 OID 526970)
-- Name: AssetType; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."AssetType" AS ENUM (
    'INFORMATION',
    'SOFTWARE',
    'HARDWARE',
    'SERVICE',
    'PEOPLE',
    'FACILITY',
    'OTHER'
);


ALTER TYPE public."AssetType" OWNER TO grc_dbuser;

--
-- TOC entry 914 (class 1247 OID 527088)
-- Name: ComplianceStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."ComplianceStatus" AS ENUM (
    'COMPLIANT',
    'PARTIALLY_COMPLIANT',
    'NON_COMPLIANT',
    'NOT_APPLICABLE',
    'NOT_ASSESSED'
);


ALTER TYPE public."ComplianceStatus" OWNER TO grc_dbuser;

--
-- TOC entry 908 (class 1247 OID 527064)
-- Name: ControlStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."ControlStatus" AS ENUM (
    'PLANNED',
    'PARTIAL',
    'IMPLEMENTED',
    'NOT_APPLICABLE'
);


ALTER TYPE public."ControlStatus" OWNER TO grc_dbuser;

--
-- TOC entry 1025 (class 1247 OID 527695)
-- Name: EvaluationPeriod; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."EvaluationPeriod" AS ENUM (
    'WEEKLY',
    'MONTHLY',
    'QUARTERLY',
    'SEMIANNUAL',
    'ANNUAL'
);


ALTER TYPE public."EvaluationPeriod" OWNER TO grc_dbuser;

--
-- TOC entry 917 (class 1247 OID 527100)
-- Name: EvidenceType; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."EvidenceType" AS ENUM (
    'DOCUMENT',
    'SCREENSHOT',
    'REPORT',
    'POLICY',
    'PROCEDURE',
    'CERTIFICATE',
    'OTHER'
);


ALTER TYPE public."EvidenceType" OWNER TO grc_dbuser;

--
-- TOC entry 1064 (class 1247 OID 528714)
-- Name: FishboneBranchType; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."FishboneBranchType" AS ENUM (
    'MACHINES',
    'METHODS',
    'MATERIALS',
    'PEOPLE',
    'MEASUREMENT',
    'ENVIRONMENT'
);


ALTER TYPE public."FishboneBranchType" OWNER TO grc_dbuser;

--
-- TOC entry 1031 (class 1247 OID 527808)
-- Name: GapStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."GapStatus" AS ENUM (
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED',
    'CLOSED'
);


ALTER TYPE public."GapStatus" OWNER TO grc_dbuser;

--
-- TOC entry 1028 (class 1247 OID 527801)
-- Name: GapType; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."GapType" AS ENUM (
    'DOCUMENTAL',
    'TECHNOLOGICAL',
    'PROCESSUAL'
);


ALTER TYPE public."GapType" OWNER TO grc_dbuser;

--
-- TOC entry 1061 (class 1247 OID 528702)
-- Name: IncidentPhaseType; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."IncidentPhaseType" AS ENUM (
    'CREATION',
    'ANALYSIS',
    'INVESTIGATION',
    'CORRECTION',
    'RECOVERY'
);


ALTER TYPE public."IncidentPhaseType" OWNER TO grc_dbuser;

--
-- TOC entry 1058 (class 1247 OID 528692)
-- Name: IncidentSeverity; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."IncidentSeverity" AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);


ALTER TYPE public."IncidentSeverity" OWNER TO grc_dbuser;

--
-- TOC entry 1055 (class 1247 OID 528679)
-- Name: IncidentStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."IncidentStatus" AS ENUM (
    'OPEN',
    'IN_ANALYSIS',
    'IN_INVESTIGATION',
    'IN_CORRECTION',
    'IN_RECOVERY',
    'CLOSED'
);


ALTER TYPE public."IncidentStatus" OWNER TO grc_dbuser;

--
-- TOC entry 911 (class 1247 OID 527074)
-- Name: MaturityLevel; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."MaturityLevel" AS ENUM (
    'L0_NOT_EXISTING',
    'L1_INITIAL',
    'L2_REPEATABLE',
    'L3_DEFINED',
    'L4_MANAGED',
    'L5_OPTIMIZING'
);


ALTER TYPE public."MaturityLevel" OWNER TO grc_dbuser;

--
-- TOC entry 905 (class 1247 OID 527054)
-- Name: ObjectiveStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."ObjectiveStatus" AS ENUM (
    'DRAFT',
    'ACTIVE',
    'COMPLETED',
    'CANCELLED'
);


ALTER TYPE public."ObjectiveStatus" OWNER TO grc_dbuser;

--
-- TOC entry 893 (class 1247 OID 527006)
-- Name: RiskLevel; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."RiskLevel" AS ENUM (
    'VERY_LOW',
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);


ALTER TYPE public."RiskLevel" OWNER TO grc_dbuser;

--
-- TOC entry 896 (class 1247 OID 527018)
-- Name: RiskStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."RiskStatus" AS ENUM (
    'IDENTIFIED',
    'UNDER_ANALYSIS',
    'TREATED',
    'ACCEPTED',
    'CLOSED',
    'MONITORING'
);


ALTER TYPE public."RiskStatus" OWNER TO grc_dbuser;

--
-- TOC entry 881 (class 1247 OID 526953)
-- Name: Role; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."Role" AS ENUM (
    'SUPER_ADMIN',
    'ORG_ADMIN',
    'CISO',
    'RISK_ANALYST',
    'COMPLIANCE_OFFICER',
    'ASSET_OWNER',
    'AUDITOR',
    'VIEWER'
);


ALTER TYPE public."Role" OWNER TO grc_dbuser;

--
-- TOC entry 998 (class 1247 OID 527528)
-- Name: SupplierAssessmentStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."SupplierAssessmentStatus" AS ENUM (
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED'
);


ALTER TYPE public."SupplierAssessmentStatus" OWNER TO grc_dbuser;

--
-- TOC entry 992 (class 1247 OID 527510)
-- Name: SupplierCriticality; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."SupplierCriticality" AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);


ALTER TYPE public."SupplierCriticality" OWNER TO grc_dbuser;

--
-- TOC entry 995 (class 1247 OID 527520)
-- Name: SupplierStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."SupplierStatus" AS ENUM (
    'ACTIVE',
    'INACTIVE',
    'SUSPENDED'
);


ALTER TYPE public."SupplierStatus" OWNER TO grc_dbuser;

--
-- TOC entry 902 (class 1247 OID 527042)
-- Name: TreatmentStatus; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."TreatmentStatus" AS ENUM (
    'PLANNED',
    'IN_PROGRESS',
    'IMPLEMENTED',
    'VERIFIED',
    'CANCELLED'
);


ALTER TYPE public."TreatmentStatus" OWNER TO grc_dbuser;

--
-- TOC entry 899 (class 1247 OID 527032)
-- Name: TreatmentType; Type: TYPE; Schema: public; Owner: grc_dbuser
--

CREATE TYPE public."TreatmentType" AS ENUM (
    'ACCEPT',
    'MITIGATE',
    'TRANSFER',
    'AVOID'
);


ALTER TYPE public."TreatmentType" OWNER TO grc_dbuser;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 245 (class 1259 OID 527647)
-- Name: _CybersecurityObjectiveToStrategicObjective; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public."_CybersecurityObjectiveToStrategicObjective" (
    "A" text NOT NULL,
    "B" text NOT NULL
);


ALTER TABLE public."_CybersecurityObjectiveToStrategicObjective" OWNER TO grc_dbuser;

--
-- TOC entry 251 (class 1259 OID 528065)
-- Name: access_logs; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.access_logs (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "performedById" text NOT NULL,
    "iamUserId" text NOT NULL,
    "assetId" text NOT NULL,
    action public."AccessAction" NOT NULL,
    profile public."AccessProfile",
    "hasMfa" boolean,
    "riskLevel" public."RiskLevel",
    observations text,
    "performedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.access_logs OWNER TO grc_dbuser;

--
-- TOC entry 217 (class 1259 OID 527133)
-- Name: accounts; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.accounts (
    id text NOT NULL,
    "userId" text NOT NULL,
    type text NOT NULL,
    provider text NOT NULL,
    "providerAccountId" text NOT NULL,
    refresh_token text,
    access_token text,
    expires_at integer,
    token_type text,
    scope text,
    id_token text,
    session_state text
);


ALTER TABLE public.accounts OWNER TO grc_dbuser;

--
-- TOC entry 250 (class 1259 OID 528052)
-- Name: asset_accesses; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.asset_accesses (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "iamUserId" text NOT NULL,
    "assetId" text NOT NULL,
    profile public."AccessProfile" DEFAULT 'NORMAL'::public."AccessProfile" NOT NULL,
    "hasMfa" boolean DEFAULT false NOT NULL,
    "riskLevel" public."RiskLevel" DEFAULT 'LOW'::public."RiskLevel" NOT NULL,
    observations text,
    "isActive" boolean DEFAULT true NOT NULL,
    "grantedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "revokedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.asset_accesses OWNER TO grc_dbuser;

--
-- TOC entry 223 (class 1259 OID 527180)
-- Name: asset_categories; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.asset_categories (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    name text NOT NULL,
    description text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.asset_categories OWNER TO grc_dbuser;

--
-- TOC entry 224 (class 1259 OID 527188)
-- Name: assets; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.assets (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "categoryId" text,
    "ownerId" text NOT NULL,
    code text,
    name text NOT NULL,
    description text,
    type public."AssetType" NOT NULL,
    classification public."AssetClassification" DEFAULT 'INTERNAL'::public."AssetClassification" NOT NULL,
    status public."AssetStatus" DEFAULT 'ACTIVE'::public."AssetStatus" NOT NULL,
    location text,
    value text,
    criticality integer DEFAULT 3 NOT NULL,
    version text,
    "acquisitionDate" timestamp(3) without time zone,
    "reviewDate" timestamp(3) without time zone,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "documentationUrl" text,
    "supplierId" text,
    tags text[],
    "manageAccess" boolean DEFAULT false NOT NULL
);


ALTER TABLE public.assets OWNER TO grc_dbuser;

--
-- TOC entry 238 (class 1259 OID 527321)
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.audit_logs (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "userId" text NOT NULL,
    action text NOT NULL,
    entity text NOT NULL,
    "entityId" text,
    "oldValues" jsonb,
    "newValues" jsonb,
    "ipAddress" text,
    "userAgent" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.audit_logs OWNER TO grc_dbuser;

--
-- TOC entry 237 (class 1259 OID 527312)
-- Name: compliance_assessments; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.compliance_assessments (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "frameworkId" text,
    title text NOT NULL,
    description text,
    "assessedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "assessedBy" text,
    score double precision,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.compliance_assessments OWNER TO grc_dbuser;

--
-- TOC entry 230 (class 1259 OID 527249)
-- Name: compliance_frameworks; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.compliance_frameworks (
    id text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    version text,
    description text,
    publisher text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.compliance_frameworks OWNER TO grc_dbuser;

--
-- TOC entry 248 (class 1259 OID 527826)
-- Name: control_gaps; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.control_gaps (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "frameworkControlId" text NOT NULL,
    type public."GapType" NOT NULL,
    description text,
    "responsibleEmail" text,
    "dueDate" timestamp(3) without time zone,
    status public."GapStatus" DEFAULT 'OPEN'::public."GapStatus" NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.control_gaps OWNER TO grc_dbuser;

--
-- TOC entry 235 (class 1259 OID 527294)
-- Name: control_mappings; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.control_mappings (
    id text NOT NULL,
    "organizationalControlId" text NOT NULL,
    "frameworkControlId" text NOT NULL,
    "complianceStatus" public."ComplianceStatus" DEFAULT 'NOT_ASSESSED'::public."ComplianceStatus" NOT NULL,
    notes text,
    "assessedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.control_mappings OWNER TO grc_dbuser;

--
-- TOC entry 246 (class 1259 OID 527668)
-- Name: cyber_objective_evaluations; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.cyber_objective_evaluations (
    id text NOT NULL,
    "cybersecurityObjectiveId" text NOT NULL,
    "organizationId" text NOT NULL,
    "evaluatedAt" timestamp(3) without time zone NOT NULL,
    period text,
    indicator text NOT NULL,
    notes text,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.cyber_objective_evaluations OWNER TO grc_dbuser;

--
-- TOC entry 222 (class 1259 OID 527171)
-- Name: cybersecurity_objectives; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.cybersecurity_objectives (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    code text,
    title text NOT NULL,
    description text,
    owner text,
    status public."ObjectiveStatus" DEFAULT 'DRAFT'::public."ObjectiveStatus" NOT NULL,
    kpi text,
    target text,
    "startDate" timestamp(3) without time zone,
    "endDate" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "evaluationPeriod" public."EvaluationPeriod",
    "nextReviewAt" timestamp(3) without time zone
);


ALTER TABLE public.cybersecurity_objectives OWNER TO grc_dbuser;

--
-- TOC entry 236 (class 1259 OID 527303)
-- Name: evidence; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.evidence (
    id text NOT NULL,
    "organizationalControlId" text NOT NULL,
    title text NOT NULL,
    description text,
    "evidenceType" public."EvidenceType" DEFAULT 'DOCUMENT'::public."EvidenceType" NOT NULL,
    "fileUrl" text,
    "fileName" text,
    "collectedAt" timestamp(3) without time zone,
    "expiresAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.evidence OWNER TO grc_dbuser;

--
-- TOC entry 247 (class 1259 OID 527817)
-- Name: framework_control_applicabilities; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.framework_control_applicabilities (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "frameworkControlId" text NOT NULL,
    "isApplicable" boolean DEFAULT true NOT NULL,
    justification text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.framework_control_applicabilities OWNER TO grc_dbuser;

--
-- TOC entry 232 (class 1259 OID 527266)
-- Name: framework_controls; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.framework_controls (
    id text NOT NULL,
    "domainId" text NOT NULL,
    code text NOT NULL,
    title text NOT NULL,
    description text,
    guidance text,
    "isMandatory" boolean DEFAULT true NOT NULL,
    "order" integer DEFAULT 0 NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL
);


ALTER TABLE public.framework_controls OWNER TO grc_dbuser;

--
-- TOC entry 231 (class 1259 OID 527258)
-- Name: framework_domains; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.framework_domains (
    id text NOT NULL,
    "frameworkId" text NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    description text,
    "order" integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.framework_domains OWNER TO grc_dbuser;

--
-- TOC entry 249 (class 1259 OID 528043)
-- Name: iam_users; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.iam_users (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    name text NOT NULL,
    email text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.iam_users OWNER TO grc_dbuser;

--
-- TOC entry 255 (class 1259 OID 528754)
-- Name: incident_cause_effects; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.incident_cause_effects (
    id text NOT NULL,
    "incidentId" text NOT NULL,
    cause text NOT NULL,
    effect text NOT NULL,
    "order" integer DEFAULT 0 NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.incident_cause_effects OWNER TO grc_dbuser;

--
-- TOC entry 254 (class 1259 OID 528746)
-- Name: incident_fishbone_tags; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.incident_fishbone_tags (
    id text NOT NULL,
    "incidentId" text NOT NULL,
    branch public."FishboneBranchType" NOT NULL,
    tag text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


ALTER TABLE public.incident_fishbone_tags OWNER TO grc_dbuser;

--
-- TOC entry 256 (class 1259 OID 528763)
-- Name: incident_five_whys; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.incident_five_whys (
    id text NOT NULL,
    "incidentId" text NOT NULL,
    "chainIndex" integer DEFAULT 0 NOT NULL,
    level integer NOT NULL,
    why text NOT NULL,
    answer text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.incident_five_whys OWNER TO grc_dbuser;

--
-- TOC entry 253 (class 1259 OID 528738)
-- Name: incident_phases; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.incident_phases (
    id text NOT NULL,
    "incidentId" text NOT NULL,
    "phaseType" public."IncidentPhaseType" NOT NULL,
    "occurredAt" timestamp(3) without time zone NOT NULL,
    "registeredById" text NOT NULL,
    responsible text,
    details text,
    "pendingItems" text,
    "sharepointUrl" text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.incident_phases OWNER TO grc_dbuser;

--
-- TOC entry 252 (class 1259 OID 528727)
-- Name: incidents; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.incidents (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    code text,
    title text NOT NULL,
    description text,
    severity public."IncidentSeverity" DEFAULT 'MEDIUM'::public."IncidentSeverity" NOT NULL,
    status public."IncidentStatus" DEFAULT 'OPEN'::public."IncidentStatus" NOT NULL,
    responsible text,
    "detectedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "resolvedAt" timestamp(3) without time zone,
    notes text,
    "createdById" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.incidents OWNER TO grc_dbuser;

--
-- TOC entry 233 (class 1259 OID 527275)
-- Name: organization_frameworks; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.organization_frameworks (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "frameworkId" text NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "adoptedAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    scope text
);


ALTER TABLE public.organization_frameworks OWNER TO grc_dbuser;

--
-- TOC entry 234 (class 1259 OID 527284)
-- Name: organizational_controls; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.organizational_controls (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "ownerId" text NOT NULL,
    code text,
    title text NOT NULL,
    description text,
    "controlType" text,
    status public."ControlStatus" DEFAULT 'PLANNED'::public."ControlStatus" NOT NULL,
    "maturityLevel" public."MaturityLevel" DEFAULT 'L1_INITIAL'::public."MaturityLevel" NOT NULL,
    "implementedAt" timestamp(3) without time zone,
    "reviewDate" timestamp(3) without time zone,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.organizational_controls OWNER TO grc_dbuser;

--
-- TOC entry 215 (class 1259 OID 527115)
-- Name: organizations; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.organizations (
    id text NOT NULL,
    name text NOT NULL,
    nif text,
    sector text,
    address text,
    "logoUrl" text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.organizations OWNER TO grc_dbuser;

--
-- TOC entry 228 (class 1259 OID 527226)
-- Name: risk_assessments; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.risk_assessments (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    "assetId" text NOT NULL,
    "threatId" text,
    "vulnerabilityId" text,
    "ownerId" text NOT NULL,
    code text,
    title text NOT NULL,
    description text,
    probability integer DEFAULT 3 NOT NULL,
    impact integer DEFAULT 3 NOT NULL,
    "riskScore" integer DEFAULT 9 NOT NULL,
    "riskLevel" public."RiskLevel" DEFAULT 'MEDIUM'::public."RiskLevel" NOT NULL,
    "residualProbability" integer,
    "residualImpact" integer,
    "residualRiskScore" integer,
    "residualRiskLevel" public."RiskLevel",
    status public."RiskStatus" DEFAULT 'IDENTIFIED'::public."RiskStatus" NOT NULL,
    "detectionDate" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "reviewDate" timestamp(3) without time zone,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "residualCommunicatedAt" timestamp(3) without time zone,
    "residualCommunicatedTo" text,
    "residualTreatmentType" public."TreatmentType"
);


ALTER TABLE public.risk_assessments OWNER TO grc_dbuser;

--
-- TOC entry 229 (class 1259 OID 527240)
-- Name: risk_treatments; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.risk_treatments (
    id text NOT NULL,
    "riskAssessmentId" text NOT NULL,
    "responsibleId" text NOT NULL,
    "treatmentType" public."TreatmentType" NOT NULL,
    title text NOT NULL,
    description text,
    cost double precision,
    deadline timestamp(3) without time zone,
    status public."TreatmentStatus" DEFAULT 'PLANNED'::public."TreatmentStatus" NOT NULL,
    "completedAt" timestamp(3) without time zone,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "sharepointUrl" text,
    "residualImpact" integer,
    "residualProbability" integer,
    "residualRiskLevel" public."RiskLevel",
    "residualRiskScore" integer
);


ALTER TABLE public.risk_treatments OWNER TO grc_dbuser;

--
-- TOC entry 218 (class 1259 OID 527140)
-- Name: sessions; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.sessions (
    id text NOT NULL,
    "sessionToken" text NOT NULL,
    "userId" text NOT NULL,
    expires timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.sessions OWNER TO grc_dbuser;

--
-- TOC entry 221 (class 1259 OID 527162)
-- Name: strategic_objectives; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.strategic_objectives (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    code text,
    title text NOT NULL,
    description text,
    owner text,
    status public."ObjectiveStatus" DEFAULT 'DRAFT'::public."ObjectiveStatus" NOT NULL,
    "startDate" timestamp(3) without time zone,
    "endDate" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.strategic_objectives OWNER TO grc_dbuser;

--
-- TOC entry 244 (class 1259 OID 527577)
-- Name: supplier_assessment_answers; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.supplier_assessment_answers (
    id text NOT NULL,
    "assessmentId" text NOT NULL,
    "questionId" text NOT NULL,
    "optionId" text NOT NULL
);


ALTER TABLE public.supplier_assessment_answers OWNER TO grc_dbuser;

--
-- TOC entry 243 (class 1259 OID 527568)
-- Name: supplier_assessments; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.supplier_assessments (
    id text NOT NULL,
    "supplierId" text NOT NULL,
    "questionnaireId" text NOT NULL,
    "organizationId" text NOT NULL,
    "assessedById" text NOT NULL,
    score double precision,
    status public."SupplierAssessmentStatus" DEFAULT 'IN_PROGRESS'::public."SupplierAssessmentStatus" NOT NULL,
    notes text,
    "completedAt" timestamp(3) without time zone,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.supplier_assessments OWNER TO grc_dbuser;

--
-- TOC entry 242 (class 1259 OID 527560)
-- Name: supplier_question_options; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.supplier_question_options (
    id text NOT NULL,
    "questionId" text NOT NULL,
    label text NOT NULL,
    score double precision NOT NULL,
    "order" integer DEFAULT 0 NOT NULL
);


ALTER TABLE public.supplier_question_options OWNER TO grc_dbuser;

--
-- TOC entry 240 (class 1259 OID 527545)
-- Name: supplier_questionnaires; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.supplier_questionnaires (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    name text NOT NULL,
    description text,
    "fileName" text NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.supplier_questionnaires OWNER TO grc_dbuser;

--
-- TOC entry 241 (class 1259 OID 527553)
-- Name: supplier_questions; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.supplier_questions (
    id text NOT NULL,
    "questionnaireId" text NOT NULL,
    num integer NOT NULL,
    weight double precision NOT NULL,
    text text NOT NULL
);


ALTER TABLE public.supplier_questions OWNER TO grc_dbuser;

--
-- TOC entry 239 (class 1259 OID 527535)
-- Name: suppliers; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.suppliers (
    id text NOT NULL,
    "organizationId" text NOT NULL,
    name text NOT NULL,
    nif text,
    email text,
    phone text,
    website text,
    sector text,
    criticality public."SupplierCriticality" DEFAULT 'MEDIUM'::public."SupplierCriticality" NOT NULL,
    status public."SupplierStatus" DEFAULT 'ACTIVE'::public."SupplierStatus" NOT NULL,
    notes text,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "documentationUrl" text,
    "requiresNda" boolean DEFAULT false NOT NULL,
    "requiresRiskAssessment" boolean DEFAULT false NOT NULL
);


ALTER TABLE public.suppliers OWNER TO grc_dbuser;

--
-- TOC entry 225 (class 1259 OID 527199)
-- Name: threat_categories; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.threat_categories (
    id text NOT NULL,
    "organizationId" text,
    name text NOT NULL,
    description text,
    "isSystem" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL
);


ALTER TABLE public.threat_categories OWNER TO grc_dbuser;

--
-- TOC entry 226 (class 1259 OID 527208)
-- Name: threats; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.threats (
    id text NOT NULL,
    "organizationId" text,
    "categoryId" text,
    name text NOT NULL,
    description text,
    source text,
    "isSystem" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL
);


ALTER TABLE public.threats OWNER TO grc_dbuser;

--
-- TOC entry 220 (class 1259 OID 527152)
-- Name: user_organizations; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.user_organizations (
    id text NOT NULL,
    "userId" text NOT NULL,
    "organizationId" text NOT NULL,
    role public."Role" DEFAULT 'VIEWER'::public."Role" NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.user_organizations OWNER TO grc_dbuser;

--
-- TOC entry 216 (class 1259 OID 527124)
-- Name: users; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.users (
    id text NOT NULL,
    name text,
    email text NOT NULL,
    "emailVerified" timestamp(3) without time zone,
    image text,
    password text,
    "isActive" boolean DEFAULT true NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.users OWNER TO grc_dbuser;

--
-- TOC entry 219 (class 1259 OID 527147)
-- Name: verification_tokens; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.verification_tokens (
    identifier text NOT NULL,
    token text NOT NULL,
    expires timestamp(3) without time zone NOT NULL
);


ALTER TABLE public.verification_tokens OWNER TO grc_dbuser;

--
-- TOC entry 227 (class 1259 OID 527217)
-- Name: vulnerabilities; Type: TABLE; Schema: public; Owner: grc_dbuser
--

CREATE TABLE public.vulnerabilities (
    id text NOT NULL,
    "organizationId" text,
    name text NOT NULL,
    description text,
    "cveId" text,
    "isSystem" boolean DEFAULT false NOT NULL,
    "createdAt" timestamp(3) without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    "updatedAt" timestamp(3) without time zone NOT NULL,
    "isActive" boolean DEFAULT true NOT NULL
);


ALTER TABLE public.vulnerabilities OWNER TO grc_dbuser;


--
-- TOC entry 3607 (class 2606 OID 527653)
-- Name: _CybersecurityObjectiveToStrategicObjective _CybersecurityObjectiveToStrategicObjective_AB_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public."_CybersecurityObjectiveToStrategicObjective"
    ADD CONSTRAINT "_CybersecurityObjectiveToStrategicObjective_AB_pkey" PRIMARY KEY ("A", "B");


--
-- TOC entry 3631 (class 2606 OID 528073)
-- Name: access_logs access_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.access_logs
    ADD CONSTRAINT access_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 3535 (class 2606 OID 527139)
-- Name: accounts accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT accounts_pkey PRIMARY KEY (id);


--
-- TOC entry 3626 (class 2606 OID 528064)
-- Name: asset_accesses asset_accesses_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.asset_accesses
    ADD CONSTRAINT asset_accesses_pkey PRIMARY KEY (id);


--
-- TOC entry 3550 (class 2606 OID 527187)
-- Name: asset_categories asset_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.asset_categories
    ADD CONSTRAINT asset_categories_pkey PRIMARY KEY (id);


--
-- TOC entry 3552 (class 2606 OID 527198)
-- Name: assets assets_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT assets_pkey PRIMARY KEY (id);


--
-- TOC entry 3585 (class 2606 OID 527328)
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- TOC entry 3581 (class 2606 OID 527320)
-- Name: compliance_assessments compliance_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.compliance_assessments
    ADD CONSTRAINT compliance_assessments_pkey PRIMARY KEY (id);


--
-- TOC entry 3565 (class 2606 OID 527257)
-- Name: compliance_frameworks compliance_frameworks_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.compliance_frameworks
    ADD CONSTRAINT compliance_frameworks_pkey PRIMARY KEY (id);


--
-- TOC entry 3617 (class 2606 OID 527834)
-- Name: control_gaps control_gaps_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.control_gaps
    ADD CONSTRAINT control_gaps_pkey PRIMARY KEY (id);


--
-- TOC entry 3577 (class 2606 OID 527302)
-- Name: control_mappings control_mappings_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.control_mappings
    ADD CONSTRAINT control_mappings_pkey PRIMARY KEY (id);


--
-- TOC entry 3612 (class 2606 OID 527675)
-- Name: cyber_objective_evaluations cyber_objective_evaluations_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.cyber_objective_evaluations
    ADD CONSTRAINT cyber_objective_evaluations_pkey PRIMARY KEY (id);


--
-- TOC entry 3548 (class 2606 OID 527179)
-- Name: cybersecurity_objectives cybersecurity_objectives_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.cybersecurity_objectives
    ADD CONSTRAINT cybersecurity_objectives_pkey PRIMARY KEY (id);


--
-- TOC entry 3579 (class 2606 OID 527311)
-- Name: evidence evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT evidence_pkey PRIMARY KEY (id);


--
-- TOC entry 3615 (class 2606 OID 527825)
-- Name: framework_control_applicabilities framework_control_applicabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_control_applicabilities
    ADD CONSTRAINT framework_control_applicabilities_pkey PRIMARY KEY (id);


--
-- TOC entry 3569 (class 2606 OID 527274)
-- Name: framework_controls framework_controls_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_controls
    ADD CONSTRAINT framework_controls_pkey PRIMARY KEY (id);


--
-- TOC entry 3567 (class 2606 OID 527265)
-- Name: framework_domains framework_domains_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_domains
    ADD CONSTRAINT framework_domains_pkey PRIMARY KEY (id);


--
-- TOC entry 3621 (class 2606 OID 528051)
-- Name: iam_users iam_users_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.iam_users
    ADD CONSTRAINT iam_users_pkey PRIMARY KEY (id);


--
-- TOC entry 3643 (class 2606 OID 528762)
-- Name: incident_cause_effects incident_cause_effects_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_cause_effects
    ADD CONSTRAINT incident_cause_effects_pkey PRIMARY KEY (id);


--
-- TOC entry 3640 (class 2606 OID 528753)
-- Name: incident_fishbone_tags incident_fishbone_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_fishbone_tags
    ADD CONSTRAINT incident_fishbone_tags_pkey PRIMARY KEY (id);


--
-- TOC entry 3646 (class 2606 OID 528771)
-- Name: incident_five_whys incident_five_whys_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_five_whys
    ADD CONSTRAINT incident_five_whys_pkey PRIMARY KEY (id);


--
-- TOC entry 3637 (class 2606 OID 528745)
-- Name: incident_phases incident_phases_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_phases
    ADD CONSTRAINT incident_phases_pkey PRIMARY KEY (id);


--
-- TOC entry 3634 (class 2606 OID 528737)
-- Name: incidents incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_pkey PRIMARY KEY (id);


--
-- TOC entry 3572 (class 2606 OID 527283)
-- Name: organization_frameworks organization_frameworks_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organization_frameworks
    ADD CONSTRAINT organization_frameworks_pkey PRIMARY KEY (id);


--
-- TOC entry 3574 (class 2606 OID 527293)
-- Name: organizational_controls organizational_controls_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organizational_controls
    ADD CONSTRAINT organizational_controls_pkey PRIMARY KEY (id);


--
-- TOC entry 3530 (class 2606 OID 527123)
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- TOC entry 3560 (class 2606 OID 527239)
-- Name: risk_assessments risk_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_assessments
    ADD CONSTRAINT risk_assessments_pkey PRIMARY KEY (id);


--
-- TOC entry 3562 (class 2606 OID 527248)
-- Name: risk_treatments risk_treatments_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_treatments
    ADD CONSTRAINT risk_treatments_pkey PRIMARY KEY (id);


--
-- TOC entry 3538 (class 2606 OID 527146)
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- TOC entry 3546 (class 2606 OID 527170)
-- Name: strategic_objectives strategic_objectives_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.strategic_objectives
    ADD CONSTRAINT strategic_objectives_pkey PRIMARY KEY (id);


--
-- TOC entry 3605 (class 2606 OID 527583)
-- Name: supplier_assessment_answers supplier_assessment_answers_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessment_answers
    ADD CONSTRAINT supplier_assessment_answers_pkey PRIMARY KEY (id);


--
-- TOC entry 3600 (class 2606 OID 527576)
-- Name: supplier_assessments supplier_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessments
    ADD CONSTRAINT supplier_assessments_pkey PRIMARY KEY (id);


--
-- TOC entry 3596 (class 2606 OID 527567)
-- Name: supplier_question_options supplier_question_options_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_question_options
    ADD CONSTRAINT supplier_question_options_pkey PRIMARY KEY (id);


--
-- TOC entry 3591 (class 2606 OID 527552)
-- Name: supplier_questionnaires supplier_questionnaires_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_questionnaires
    ADD CONSTRAINT supplier_questionnaires_pkey PRIMARY KEY (id);


--
-- TOC entry 3593 (class 2606 OID 527559)
-- Name: supplier_questions supplier_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_questions
    ADD CONSTRAINT supplier_questions_pkey PRIMARY KEY (id);


--
-- TOC entry 3588 (class 2606 OID 527544)
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (id);


--
-- TOC entry 3554 (class 2606 OID 527207)
-- Name: threat_categories threat_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.threat_categories
    ADD CONSTRAINT threat_categories_pkey PRIMARY KEY (id);


--
-- TOC entry 3556 (class 2606 OID 527216)
-- Name: threats threats_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.threats
    ADD CONSTRAINT threats_pkey PRIMARY KEY (id);


--
-- TOC entry 3543 (class 2606 OID 527161)
-- Name: user_organizations user_organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.user_organizations
    ADD CONSTRAINT user_organizations_pkey PRIMARY KEY (id);


--
-- TOC entry 3533 (class 2606 OID 527132)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 3558 (class 2606 OID 527225)
-- Name: vulnerabilities vulnerabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.vulnerabilities
    ADD CONSTRAINT vulnerabilities_pkey PRIMARY KEY (id);


--
-- TOC entry 3608 (class 1259 OID 527654)
-- Name: _CybersecurityObjectiveToStrategicObjective_B_index; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "_CybersecurityObjectiveToStrategicObjective_B_index" ON public."_CybersecurityObjectiveToStrategicObjective" USING btree ("B");


--
-- TOC entry 3627 (class 1259 OID 528081)
-- Name: access_logs_assetId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "access_logs_assetId_idx" ON public.access_logs USING btree ("assetId");


--
-- TOC entry 3628 (class 1259 OID 528080)
-- Name: access_logs_iamUserId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "access_logs_iamUserId_idx" ON public.access_logs USING btree ("iamUserId");


--
-- TOC entry 3629 (class 1259 OID 528079)
-- Name: access_logs_organizationId_performedAt_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "access_logs_organizationId_performedAt_idx" ON public.access_logs USING btree ("organizationId", "performedAt");


--
-- TOC entry 3536 (class 1259 OID 527331)
-- Name: accounts_provider_providerAccountId_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON public.accounts USING btree (provider, "providerAccountId");


--
-- TOC entry 3622 (class 1259 OID 528077)
-- Name: asset_accesses_assetId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "asset_accesses_assetId_idx" ON public.asset_accesses USING btree ("assetId");


--
-- TOC entry 3623 (class 1259 OID 528078)
-- Name: asset_accesses_iamUserId_assetId_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "asset_accesses_iamUserId_assetId_key" ON public.asset_accesses USING btree ("iamUserId", "assetId");


--
-- TOC entry 3624 (class 1259 OID 528076)
-- Name: asset_accesses_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "asset_accesses_organizationId_idx" ON public.asset_accesses USING btree ("organizationId");


--
-- TOC entry 3582 (class 1259 OID 527340)
-- Name: audit_logs_entity_entityId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "audit_logs_entity_entityId_idx" ON public.audit_logs USING btree (entity, "entityId");


--
-- TOC entry 3583 (class 1259 OID 527339)
-- Name: audit_logs_organizationId_createdAt_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "audit_logs_organizationId_createdAt_idx" ON public.audit_logs USING btree ("organizationId", "createdAt");


--
-- TOC entry 3563 (class 1259 OID 527336)
-- Name: compliance_frameworks_code_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX compliance_frameworks_code_key ON public.compliance_frameworks USING btree (code);


--
-- TOC entry 3575 (class 1259 OID 527338)
-- Name: control_mappings_organizationalControlId_frameworkControlId_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "control_mappings_organizationalControlId_frameworkControlId_key" ON public.control_mappings USING btree ("organizationalControlId", "frameworkControlId");


--
-- TOC entry 3609 (class 1259 OID 527676)
-- Name: cyber_objective_evaluations_cybersecurityObjectiveId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "cyber_objective_evaluations_cybersecurityObjectiveId_idx" ON public.cyber_objective_evaluations USING btree ("cybersecurityObjectiveId");


--
-- TOC entry 3610 (class 1259 OID 527677)
-- Name: cyber_objective_evaluations_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "cyber_objective_evaluations_organizationId_idx" ON public.cyber_objective_evaluations USING btree ("organizationId");


--
-- TOC entry 3613 (class 1259 OID 527835)
-- Name: framework_control_applicabilities_organizationId_frameworkC_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "framework_control_applicabilities_organizationId_frameworkC_key" ON public.framework_control_applicabilities USING btree ("organizationId", "frameworkControlId");


--
-- TOC entry 3618 (class 1259 OID 528075)
-- Name: iam_users_organizationId_email_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "iam_users_organizationId_email_key" ON public.iam_users USING btree ("organizationId", email);


--
-- TOC entry 3619 (class 1259 OID 528074)
-- Name: iam_users_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "iam_users_organizationId_idx" ON public.iam_users USING btree ("organizationId");


--
-- TOC entry 3641 (class 1259 OID 528775)
-- Name: incident_cause_effects_incidentId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "incident_cause_effects_incidentId_idx" ON public.incident_cause_effects USING btree ("incidentId");


--
-- TOC entry 3638 (class 1259 OID 528774)
-- Name: incident_fishbone_tags_incidentId_branch_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "incident_fishbone_tags_incidentId_branch_idx" ON public.incident_fishbone_tags USING btree ("incidentId", branch);


--
-- TOC entry 3644 (class 1259 OID 528776)
-- Name: incident_five_whys_incidentId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "incident_five_whys_incidentId_idx" ON public.incident_five_whys USING btree ("incidentId");


--
-- TOC entry 3635 (class 1259 OID 528773)
-- Name: incident_phases_incidentId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "incident_phases_incidentId_idx" ON public.incident_phases USING btree ("incidentId");


--
-- TOC entry 3632 (class 1259 OID 528772)
-- Name: incidents_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "incidents_organizationId_idx" ON public.incidents USING btree ("organizationId");


--
-- TOC entry 3570 (class 1259 OID 527337)
-- Name: organization_frameworks_organizationId_frameworkId_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "organization_frameworks_organizationId_frameworkId_key" ON public.organization_frameworks USING btree ("organizationId", "frameworkId");


--
-- TOC entry 3528 (class 1259 OID 527329)
-- Name: organizations_nif_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX organizations_nif_key ON public.organizations USING btree (nif);


--
-- TOC entry 3539 (class 1259 OID 527332)
-- Name: sessions_sessionToken_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "sessions_sessionToken_key" ON public.sessions USING btree ("sessionToken");


--
-- TOC entry 3602 (class 1259 OID 527590)
-- Name: supplier_assessment_answers_assessmentId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "supplier_assessment_answers_assessmentId_idx" ON public.supplier_assessment_answers USING btree ("assessmentId");


--
-- TOC entry 3603 (class 1259 OID 527591)
-- Name: supplier_assessment_answers_assessmentId_questionId_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "supplier_assessment_answers_assessmentId_questionId_key" ON public.supplier_assessment_answers USING btree ("assessmentId", "questionId");


--
-- TOC entry 3598 (class 1259 OID 527589)
-- Name: supplier_assessments_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "supplier_assessments_organizationId_idx" ON public.supplier_assessments USING btree ("organizationId");


--
-- TOC entry 3601 (class 1259 OID 527588)
-- Name: supplier_assessments_supplierId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "supplier_assessments_supplierId_idx" ON public.supplier_assessments USING btree ("supplierId");


--
-- TOC entry 3597 (class 1259 OID 527587)
-- Name: supplier_question_options_questionId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "supplier_question_options_questionId_idx" ON public.supplier_question_options USING btree ("questionId");


--
-- TOC entry 3589 (class 1259 OID 527585)
-- Name: supplier_questionnaires_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "supplier_questionnaires_organizationId_idx" ON public.supplier_questionnaires USING btree ("organizationId");


--
-- TOC entry 3594 (class 1259 OID 527586)
-- Name: supplier_questions_questionnaireId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "supplier_questions_questionnaireId_idx" ON public.supplier_questions USING btree ("questionnaireId");


--
-- TOC entry 3586 (class 1259 OID 527584)
-- Name: suppliers_organizationId_idx; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE INDEX "suppliers_organizationId_idx" ON public.suppliers USING btree ("organizationId");


--
-- TOC entry 3544 (class 1259 OID 527335)
-- Name: user_organizations_userId_organizationId_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX "user_organizations_userId_organizationId_key" ON public.user_organizations USING btree ("userId", "organizationId");


--
-- TOC entry 3531 (class 1259 OID 527330)
-- Name: users_email_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX users_email_key ON public.users USING btree (email);


--
-- TOC entry 3540 (class 1259 OID 527334)
-- Name: verification_tokens_identifier_token_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX verification_tokens_identifier_token_key ON public.verification_tokens USING btree (identifier, token);


--
-- TOC entry 3541 (class 1259 OID 527333)
-- Name: verification_tokens_token_key; Type: INDEX; Schema: public; Owner: grc_dbuser
--

CREATE UNIQUE INDEX verification_tokens_token_key ON public.verification_tokens USING btree (token);


--
-- TOC entry 3691 (class 2606 OID 527655)
-- Name: _CybersecurityObjectiveToStrategicObjective _CybersecurityObjectiveToStrategicObjective_A_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public."_CybersecurityObjectiveToStrategicObjective"
    ADD CONSTRAINT "_CybersecurityObjectiveToStrategicObjective_A_fkey" FOREIGN KEY ("A") REFERENCES public.cybersecurity_objectives(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3692 (class 2606 OID 527660)
-- Name: _CybersecurityObjectiveToStrategicObjective _CybersecurityObjectiveToStrategicObjective_B_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public."_CybersecurityObjectiveToStrategicObjective"
    ADD CONSTRAINT "_CybersecurityObjectiveToStrategicObjective_B_fkey" FOREIGN KEY ("B") REFERENCES public.strategic_objectives(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3704 (class 2606 OID 528112)
-- Name: access_logs access_logs_iamUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.access_logs
    ADD CONSTRAINT "access_logs_iamUserId_fkey" FOREIGN KEY ("iamUserId") REFERENCES public.iam_users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3705 (class 2606 OID 528102)
-- Name: access_logs access_logs_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.access_logs
    ADD CONSTRAINT "access_logs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3706 (class 2606 OID 528107)
-- Name: access_logs access_logs_performedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.access_logs
    ADD CONSTRAINT "access_logs_performedById_fkey" FOREIGN KEY ("performedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3647 (class 2606 OID 527341)
-- Name: accounts accounts_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.accounts
    ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3701 (class 2606 OID 528097)
-- Name: asset_accesses asset_accesses_assetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.asset_accesses
    ADD CONSTRAINT "asset_accesses_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES public.assets(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3702 (class 2606 OID 528092)
-- Name: asset_accesses asset_accesses_iamUserId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.asset_accesses
    ADD CONSTRAINT "asset_accesses_iamUserId_fkey" FOREIGN KEY ("iamUserId") REFERENCES public.iam_users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3703 (class 2606 OID 528087)
-- Name: asset_accesses asset_accesses_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.asset_accesses
    ADD CONSTRAINT "asset_accesses_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3652 (class 2606 OID 527371)
-- Name: asset_categories asset_categories_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.asset_categories
    ADD CONSTRAINT "asset_categories_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3653 (class 2606 OID 527381)
-- Name: assets assets_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT "assets_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public.asset_categories(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3654 (class 2606 OID 527376)
-- Name: assets assets_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT "assets_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3655 (class 2606 OID 527386)
-- Name: assets assets_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT "assets_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3656 (class 2606 OID 528015)
-- Name: assets assets_supplierId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.assets
    ADD CONSTRAINT "assets_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES public.suppliers(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3678 (class 2606 OID 527496)
-- Name: audit_logs audit_logs_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "audit_logs_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3679 (class 2606 OID 527501)
-- Name: audit_logs audit_logs_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT "audit_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3677 (class 2606 OID 527491)
-- Name: compliance_assessments compliance_assessments_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.compliance_assessments
    ADD CONSTRAINT "compliance_assessments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3698 (class 2606 OID 527851)
-- Name: control_gaps control_gaps_frameworkControlId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.control_gaps
    ADD CONSTRAINT "control_gaps_frameworkControlId_fkey" FOREIGN KEY ("frameworkControlId") REFERENCES public.framework_controls(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3699 (class 2606 OID 527846)
-- Name: control_gaps control_gaps_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.control_gaps
    ADD CONSTRAINT "control_gaps_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3674 (class 2606 OID 527481)
-- Name: control_mappings control_mappings_frameworkControlId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.control_mappings
    ADD CONSTRAINT "control_mappings_frameworkControlId_fkey" FOREIGN KEY ("frameworkControlId") REFERENCES public.framework_controls(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3675 (class 2606 OID 527476)
-- Name: control_mappings control_mappings_organizationalControlId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.control_mappings
    ADD CONSTRAINT "control_mappings_organizationalControlId_fkey" FOREIGN KEY ("organizationalControlId") REFERENCES public.organizational_controls(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3693 (class 2606 OID 527688)
-- Name: cyber_objective_evaluations cyber_objective_evaluations_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.cyber_objective_evaluations
    ADD CONSTRAINT "cyber_objective_evaluations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3694 (class 2606 OID 527678)
-- Name: cyber_objective_evaluations cyber_objective_evaluations_cybersecurityObjectiveId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.cyber_objective_evaluations
    ADD CONSTRAINT "cyber_objective_evaluations_cybersecurityObjectiveId_fkey" FOREIGN KEY ("cybersecurityObjectiveId") REFERENCES public.cybersecurity_objectives(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3695 (class 2606 OID 527683)
-- Name: cyber_objective_evaluations cyber_objective_evaluations_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.cyber_objective_evaluations
    ADD CONSTRAINT "cyber_objective_evaluations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3676 (class 2606 OID 527486)
-- Name: evidence evidence_organizationalControlId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.evidence
    ADD CONSTRAINT "evidence_organizationalControlId_fkey" FOREIGN KEY ("organizationalControlId") REFERENCES public.organizational_controls(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3696 (class 2606 OID 527841)
-- Name: framework_control_applicabilities framework_control_applicabilities_frameworkControlId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_control_applicabilities
    ADD CONSTRAINT "framework_control_applicabilities_frameworkControlId_fkey" FOREIGN KEY ("frameworkControlId") REFERENCES public.framework_controls(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3697 (class 2606 OID 527836)
-- Name: framework_control_applicabilities framework_control_applicabilities_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_control_applicabilities
    ADD CONSTRAINT "framework_control_applicabilities_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3669 (class 2606 OID 527451)
-- Name: framework_controls framework_controls_domainId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_controls
    ADD CONSTRAINT "framework_controls_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES public.framework_domains(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3668 (class 2606 OID 527446)
-- Name: framework_domains framework_domains_frameworkId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.framework_domains
    ADD CONSTRAINT "framework_domains_frameworkId_fkey" FOREIGN KEY ("frameworkId") REFERENCES public.compliance_frameworks(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3700 (class 2606 OID 528082)
-- Name: iam_users iam_users_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.iam_users
    ADD CONSTRAINT "iam_users_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3712 (class 2606 OID 528802)
-- Name: incident_cause_effects incident_cause_effects_incidentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_cause_effects
    ADD CONSTRAINT "incident_cause_effects_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES public.incidents(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3711 (class 2606 OID 528797)
-- Name: incident_fishbone_tags incident_fishbone_tags_incidentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_fishbone_tags
    ADD CONSTRAINT "incident_fishbone_tags_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES public.incidents(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3713 (class 2606 OID 528807)
-- Name: incident_five_whys incident_five_whys_incidentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_five_whys
    ADD CONSTRAINT "incident_five_whys_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES public.incidents(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3709 (class 2606 OID 528787)
-- Name: incident_phases incident_phases_incidentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_phases
    ADD CONSTRAINT "incident_phases_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES public.incidents(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3710 (class 2606 OID 528792)
-- Name: incident_phases incident_phases_registeredById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incident_phases
    ADD CONSTRAINT "incident_phases_registeredById_fkey" FOREIGN KEY ("registeredById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3707 (class 2606 OID 528782)
-- Name: incidents incidents_createdById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT "incidents_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3708 (class 2606 OID 528777)
-- Name: incidents incidents_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT "incidents_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3670 (class 2606 OID 527461)
-- Name: organization_frameworks organization_frameworks_frameworkId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organization_frameworks
    ADD CONSTRAINT "organization_frameworks_frameworkId_fkey" FOREIGN KEY ("frameworkId") REFERENCES public.compliance_frameworks(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3671 (class 2606 OID 527456)
-- Name: organization_frameworks organization_frameworks_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organization_frameworks
    ADD CONSTRAINT "organization_frameworks_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3672 (class 2606 OID 527466)
-- Name: organizational_controls organizational_controls_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organizational_controls
    ADD CONSTRAINT "organizational_controls_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3673 (class 2606 OID 527471)
-- Name: organizational_controls organizational_controls_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.organizational_controls
    ADD CONSTRAINT "organizational_controls_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3661 (class 2606 OID 527416)
-- Name: risk_assessments risk_assessments_assetId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_assessments
    ADD CONSTRAINT "risk_assessments_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES public.assets(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3662 (class 2606 OID 527411)
-- Name: risk_assessments risk_assessments_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_assessments
    ADD CONSTRAINT "risk_assessments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3663 (class 2606 OID 527431)
-- Name: risk_assessments risk_assessments_ownerId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_assessments
    ADD CONSTRAINT "risk_assessments_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3664 (class 2606 OID 527421)
-- Name: risk_assessments risk_assessments_threatId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_assessments
    ADD CONSTRAINT "risk_assessments_threatId_fkey" FOREIGN KEY ("threatId") REFERENCES public.threats(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3665 (class 2606 OID 527426)
-- Name: risk_assessments risk_assessments_vulnerabilityId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_assessments
    ADD CONSTRAINT "risk_assessments_vulnerabilityId_fkey" FOREIGN KEY ("vulnerabilityId") REFERENCES public.vulnerabilities(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3666 (class 2606 OID 527441)
-- Name: risk_treatments risk_treatments_responsibleId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_treatments
    ADD CONSTRAINT "risk_treatments_responsibleId_fkey" FOREIGN KEY ("responsibleId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3667 (class 2606 OID 527436)
-- Name: risk_treatments risk_treatments_riskAssessmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.risk_treatments
    ADD CONSTRAINT "risk_treatments_riskAssessmentId_fkey" FOREIGN KEY ("riskAssessmentId") REFERENCES public.risk_assessments(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3648 (class 2606 OID 527346)
-- Name: sessions sessions_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3651 (class 2606 OID 527361)
-- Name: strategic_objectives strategic_objectives_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.strategic_objectives
    ADD CONSTRAINT "strategic_objectives_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3688 (class 2606 OID 527632)
-- Name: supplier_assessment_answers supplier_assessment_answers_assessmentId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessment_answers
    ADD CONSTRAINT "supplier_assessment_answers_assessmentId_fkey" FOREIGN KEY ("assessmentId") REFERENCES public.supplier_assessments(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3689 (class 2606 OID 527642)
-- Name: supplier_assessment_answers supplier_assessment_answers_optionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessment_answers
    ADD CONSTRAINT "supplier_assessment_answers_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES public.supplier_question_options(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3690 (class 2606 OID 527637)
-- Name: supplier_assessment_answers supplier_assessment_answers_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessment_answers
    ADD CONSTRAINT "supplier_assessment_answers_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public.supplier_questions(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3684 (class 2606 OID 527627)
-- Name: supplier_assessments supplier_assessments_assessedById_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessments
    ADD CONSTRAINT "supplier_assessments_assessedById_fkey" FOREIGN KEY ("assessedById") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3685 (class 2606 OID 527622)
-- Name: supplier_assessments supplier_assessments_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessments
    ADD CONSTRAINT "supplier_assessments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3686 (class 2606 OID 527617)
-- Name: supplier_assessments supplier_assessments_questionnaireId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessments
    ADD CONSTRAINT "supplier_assessments_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES public.supplier_questionnaires(id) ON UPDATE CASCADE ON DELETE RESTRICT;


--
-- TOC entry 3687 (class 2606 OID 527612)
-- Name: supplier_assessments supplier_assessments_supplierId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_assessments
    ADD CONSTRAINT "supplier_assessments_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES public.suppliers(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3683 (class 2606 OID 527607)
-- Name: supplier_question_options supplier_question_options_questionId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_question_options
    ADD CONSTRAINT "supplier_question_options_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES public.supplier_questions(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3681 (class 2606 OID 527597)
-- Name: supplier_questionnaires supplier_questionnaires_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_questionnaires
    ADD CONSTRAINT "supplier_questionnaires_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3682 (class 2606 OID 527602)
-- Name: supplier_questions supplier_questions_questionnaireId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.supplier_questions
    ADD CONSTRAINT "supplier_questions_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES public.supplier_questionnaires(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3680 (class 2606 OID 527592)
-- Name: suppliers suppliers_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT "suppliers_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3657 (class 2606 OID 527391)
-- Name: threat_categories threat_categories_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.threat_categories
    ADD CONSTRAINT "threat_categories_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3658 (class 2606 OID 527401)
-- Name: threats threats_categoryId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.threats
    ADD CONSTRAINT "threats_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES public.threat_categories(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3659 (class 2606 OID 527396)
-- Name: threats threats_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.threats
    ADD CONSTRAINT "threats_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- TOC entry 3649 (class 2606 OID 527356)
-- Name: user_organizations user_organizations_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.user_organizations
    ADD CONSTRAINT "user_organizations_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3650 (class 2606 OID 527351)
-- Name: user_organizations user_organizations_userId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.user_organizations
    ADD CONSTRAINT "user_organizations_userId_fkey" FOREIGN KEY ("userId") REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE;


--
-- TOC entry 3660 (class 2606 OID 527406)
-- Name: vulnerabilities vulnerabilities_organizationId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: grc_dbuser
--

ALTER TABLE ONLY public.vulnerabilities
    ADD CONSTRAINT "vulnerabilities_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES public.organizations(id) ON UPDATE CASCADE ON DELETE SET NULL;


-- Completed on 2026-11-27 19:17:53

--
-- PostgreSQL database dump complete
--

\unrestrict JT41q9p0zRn2bYCAGcrspeqMbge9TLnN5DN0Fi1uUHr0eHkfF19OJpZrv7RAxrj

