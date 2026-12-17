import type { FullCareerDiagnosticReport } from '../career-agent/careerAgentTypes';
import type {
  CareerEightModuleLangContent,
  IdeaEightModuleLangContent,
} from '../types/intelligenceReport';
import {
  type ActivityEvidence,
  careerDomain,
  competitionRanks,
  computeAlignment,
  computeCapability,
  normalizeBreakdown,
  repairExcerpt,
} from '../career-agent/careerScoring';

type AnyRecord = Record<string, any>;

export interface DossierDimension {
  score?: number;
  label?: { en?: string; roman?: string };
  note?: { en?: string; roman?: string };
}

export type DossierDimensions = Record<string, DossierDimension>;

export interface DossierMeta {
  userName: string;
  city: string;
  generatedAt?: string;
  sessionId?: string;
  edition?: string;
  dimensions?: DossierDimensions;
}

export const DOSSIER_CSS = String.raw`
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; padding: 0; background: #EEF2F7; }
body {
  font-family: "Plus Jakarta Sans", "Avenir Next", "Segoe UI", Arial, sans-serif;
  font-size: 9pt;
  line-height: 1.5;
  color: #243246;
  background: #EEF2F7;
}
p { margin: 0 0 7px; }
strong { color: #0F1B2D; font-weight: 700; }
.dossier-page {
  width: 210mm;
  padding: 12mm 13mm 10mm;
  background: #FCFCFA;
  position: relative;
  break-inside: auto;
}
.dossier-page::before{
  content:"";
  position:absolute; inset:0;
  background:
    radial-gradient(120mm 60mm at 100% 0%, rgba(210,168,74,.10), transparent 60%),
    radial-gradient(90mm 50mm at 0% 100%, rgba(20,40,72,.05), transparent 60%);
  pointer-events:none;
}
.dossier-page > *{ position:relative; z-index:1; }
.dossier-page + .dossier-page { border-top: 1px solid #E8E1D5; }
.page-header, .page-footer {
  position: absolute;
  left: 13mm;
  right: 13mm;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-family: "Plus Jakarta Sans", Arial, sans-serif;
  font-size: 6.3pt;
  letter-spacing: 0.9px;
  text-transform: uppercase;
}
.page-header { color: #8A96A6; top: 6mm; padding-bottom: 4px; border-bottom: 1px solid #E7E2D8; margin-bottom: 8px; }
.page-footer { color: #6E7C90; bottom: 6mm; padding-top: 4px; border-top: 1px solid #EAE6DD; margin-top: 10px; }
.dossier-page.first .card { padding: 12px 14px; margin: 8px 0; }
.dossier-page.first .hero { padding: 20px 22px 16px; }
.dossier-page.first .hero h1 { font-size: 27pt; }
.dossier-page.first .hero .meta { margin-bottom: 10px; }
.dossier-page.first .module-title { font-size: 13.5pt; }
.dossier-page.first table { font-size: 6.9pt; }
.dossier-page.first td, .dossier-page.first th { padding: 5px 6px; }
.dossier-page.first .bullet-list li { margin: 2px 0; }
.card {
  background: #FFFFFF;
  border: 1px solid #E3DDD2;
  border-radius: 12px;
  padding: 14px 16px;
  margin: 10px 0;
  break-inside: auto;
  box-shadow: 0 1px 0 rgba(15,27,45,0.02);
}
.card.tight { padding: 12px 14px; margin: 8px 0; }
.eyebrow {
  font-size: 6.6pt;
  letter-spacing: 1.8px;
  text-transform: uppercase;
  color: #B85C1C;
  font-weight: 800;
  margin-bottom: 4px;
  display:flex; align-items:center; gap:8px;
}
.eyebrow::before{content:""; width:14px; height:2px; background:#D89A3A; border-radius:2px; display:inline-block;}
.eyebrow.navy { color: #334155; }
.module-title {
  font-size: 14.2pt;
  line-height: 1.2;
  color: #102038;
  font-weight: 800;
  letter-spacing: -0.3px;
  margin: 0 0 10px;
}
.module-title.small { font-size: 12.8pt; }
.serif-h {
  font-family: Georgia, "Times New Roman", serif;
  color: #C2410C;
  font-size: 12.6pt;
  font-weight: 700;
  line-height: 1.25;
  margin: 0 0 7px;
}
.serif-h.lg { font-size: 16pt; }
.serif-h.xl { font-size: 22pt; line-height: 1.12; }
.muted { color: #6B7788; }
.tiny { font-size: 6.9pt; line-height: 1.45; }
.small { font-size: 8pt; line-height: 1.48; }
.pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 6.4pt;
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  vertical-align: middle;
}
.pill-green { background: #ECF8F0; color: #1A6B42; border: 1px solid #CBE7D5; }
.pill-orange { background: #FFF4E6; color: #A14A12; border: 1px solid #F3D3A6; }
.pill-red { background: #FDECEC; color: #A12B2B; border: 1px solid #F2CACA; }
.pill-navy { background: #EDF2F8; color: #183252; border: 1px solid #D2DCE9; }
.pill-gold { background: #FBF3DD; color: #8A5A00; border: 1px solid #ECDCA8; }
.pill-grey { background: #F3F5F7; color: #425166; border: 1px solid #DCE3EB; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: stretch; }
.grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; align-items: stretch; }
.grid4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; }
.soft-green { background: #F3FAF6; border: 1px solid #D6EADF; border-radius: 10px; padding: 12px 14px; }
.soft-amber { background: #FFF9EF; border: 1px solid #F2E0B8; border-radius: 10px; padding: 12px 14px; }
.soft-yellow { background: #FFFBEF; border: 1px solid #F3E4A8; border-radius: 10px; padding: 12px 14px; }
.soft-pink { background: #FDF4F4; border: 1px solid #F1D6D6; border-radius: 10px; padding: 12px 14px; }
.soft-grey { background: #F7F9FB; border: 1px solid #E3E8EF; border-radius: 10px; padding: 12px 14px; }
.soft-cream { background: #FBF8F1; border: 1px solid #EAE1CC; border-radius: 10px; padding: 12px 14px; }
.soft-olive { background: #F5F8F1; border: 1px solid #DEE8D3; border-radius: 10px; padding: 12px 14px; }
.bullet-list { margin: 0; padding-left: 16px; }
.bullet-list li { margin: 5px 0; padding-left: 2px; }
.bullet-list.tight li { margin: 3px 0; }
.hero {
  background: linear-gradient(135deg, #0E1C31 0%, #152A45 55%, #12243D 100%);
  color: #FFFFFF;
  border-radius: 14px;
  padding: 20px 24px 18px;
  border: 1px solid #243D5E;
  box-shadow: 0 8px 24px rgba(14,28,49,0.10);
}
.hero .meta {
  font-size: 6.2pt;
  letter-spacing: 1px;
  color: #A9B9CD;
  text-transform: uppercase;
  margin-bottom: 14px;
}
.hero .kicker {
  font-size: 7pt;
  letter-spacing: 2.6px;
  color: #E0B35A;
  text-transform: uppercase;
  font-weight: 700;
  margin-bottom: 8px;
}
.hero h1 {
  font-size: 28pt;
  line-height: 1.0;
  letter-spacing: -0.9px;
  font-weight: 800;
  margin: 0 0 8px;
  color:#FFFFFF;
}
.hero .name {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 13pt;
  color: #F2D98A;
  margin-bottom: 4px;
}
.hero .sub {
  font-size: 8.2pt;
  color: #D3DEEA;
  max-width: 150mm;
  margin-bottom: 12px;
  line-height:1.55;
}
.hero .stats { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 10px; margin-top:2px; }
.stat {
  border: 1px solid #2D4668;
  background: linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02));
  border-radius: 10px;
  padding: 9px 10px;
  min-height: 56px;
}
.stat .label {
  font-size: 5.7pt;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  color: #E0B35A;
  font-weight: 700;
  margin-bottom: 4px;
}
.stat .value { font-size: 15pt; font-weight: 800; color: #FFFFFF; line-height: 1.05; }
.stat .sub { font-size: 6.2pt; color: #B9C8DA; line-height: 1.35; margin-top: 4px; }
.bar-row { display: grid; grid-template-columns: 96px 1fr 34px; gap: 10px; align-items: center; margin: 7px 0; }
.bar-label { font-size: 7.2pt; color: #415066; font-weight: 600; }
.bar-track { height: 8px; background: #EDF1F5; border-radius: 99px; overflow: hidden; box-shadow: inset 0 0 0 1px #E6EAEF; }
.bar-fill { height: 8px; border-radius: 99px; }
.bar-value { font-size: 7.2pt; font-weight: 800; color: #14263E; text-align: right; }
.snapshot-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.note { background: #FBF8F1; border: 1px solid #E8E0CC; border-radius: 10px; padding: 11px 13px; font-size: 7.3pt; color: #4E5B6D; line-height: 1.55; }
table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 7.1pt; line-height: 1.4; border:1px solid #DFD9CD; border-radius:10px; overflow:hidden; }
th {
  background: #13263F;
  color: #F4F7FA;
  font-size: 6.2pt;
  letter-spacing: 0.9px;
  text-transform: uppercase;
  text-align: left;
  padding: 7px 8px;
  border-bottom: 1px solid #13263F;
  font-weight:700;
}
td { padding: 7px 8px; border-bottom: 1px solid #E8E3D9; vertical-align: top; color: #3E4C5F; background:#FFFFFF; }
tr:last-child td { border-bottom: none; }
tr:nth-child(even) td { background: #FBFAF7; }
tr.highlight td { background: #F2FAF5; }
tr.highlight td:first-child { font-weight: 800; color: #1A5A3A; }
.chip { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 6.1pt; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; }
.chip-green { background: #E7F6EC; color: #1D6A42; border:1px solid #CFE8D8; }
.chip-amber { background: #FBF1D8; color: #8A5A12; border:1px solid #F0DEA8; }
.chip-red { background: #FBEAEA; color: #A33A3A; border:1px solid #F0D0D0; }
.track-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.track { border: 1px solid #E3DDD2; border-radius: 10px; padding: 11px 12px; background: #FFFFFF; box-shadow:0 1px 0 rgba(15,27,45,.02); }
.track.primary { border-left: 4px solid #D08A2E; background: linear-gradient(180deg,#FFFCF7,#FFFFFF); }
.track.backup { border-left: 4px solid #2A4E78; background: linear-gradient(180deg,#F8FAFD,#FFFFFF); }
.track .tag { font-size: 6.2pt; letter-spacing: 1.2px; text-transform: uppercase; font-weight: 800; color: #B85C1C; }
.track.backup .tag { color: #2A4E78; }
.track h3 { font-size: 11pt; line-height: 1.2; color: #102038; margin: 4px 0 5px; }
.track .match { font-size: 8.2pt; font-weight: 800; color: #C06A1D; }
.trap-card { background: #FFFBEF; border: 1px solid #F3E4A8; border-radius: 10px; padding: 12px 13px; break-inside: avoid; }
.trap-card .n { font-size: 6.1pt; letter-spacing: 1.2px; color: #B86A1B; font-weight: 800; text-transform: uppercase; }
.trap-card h4 { font-size: 8.6pt; color: #172435; margin: 4px 0 5px; line-height: 1.35; }
.phase { border-left: 4px solid #D08A2E; border: 1px solid #E8E1D5; border-left: 4px solid #D08A2E; border-radius: 10px; padding: 10px 10px; background: #FFFCF8; min-height:118px; }
.phase .h { font-size: 9pt; font-weight: 800; color: #102038; margin-bottom: 4px; }
.routine { background: #FFFDF7; border: 1px solid #F1E3C6; border-radius: 8px; padding: 7px; }
.routine .time { font-size: 6.1pt; letter-spacing: 1.1px; text-transform: uppercase; color: #B45309; font-weight: 800; }
.routine .dur { font-size: 8pt; font-weight: 800; color: #0E1B2E; margin: 2px 0 2px; }
.routine .focus { font-size: 6.6pt; color: #4B5563; line-height: 1.32; }
.family-bullet li { margin: 3px 0; }
.gold-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 1px solid #E6DED0; padding-bottom: 10px; margin-bottom: 12px; }
.gold-header .brand { font-size: 10pt; font-weight: 800; color: #102038; letter-spacing:-0.1px; }
.gold-header .kicker { font-size: 6.2pt; letter-spacing: 1.6px; text-transform: uppercase; color: #B85C1C; margin-top: 3px; font-weight:700; }
.gold-header .who { text-align: right; font-size: 6.5pt; color: #647385; line-height: 1.55; }
.quote {
  background: #FEF3C7;
  border-left: 5px solid #D9A441;
  border-radius: 8px;
  padding: 12px 14px 12px 30px;
  position: relative;
  color: #7C2D12;
  font-style: italic;
  font-size: 8.4pt;
  line-height: 1.48;
}
.quote::before { content: "\201C"; position: absolute; left: 10px; top: 5px; font-family: Georgia, serif; font-size: 30pt; color: #D9A441; line-height: 1; }
.num-title { display: flex; gap: 9px; align-items: flex-start; }
.num {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #C2661B;
  color: #FFFFFF;
  font-size: 8.2pt;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 1px;
}
.num.small { width: 18px; height: 18px; font-size: 7pt; }
.strength { border: 1px solid #E6E1D6; border-left: 4px solid #C2661B; border-radius: 7px; padding: 8px 9px; background: #FFFFFF; }
.strength h4 { font-size: 8.5pt; line-height: 1.25; color: #0E1B2E; margin: 0 0 3px; }
.strength p { font-size: 6.9pt; line-height: 1.38; color: #4B5563; margin: 0; }
.path-card { border: 1px solid #E3DDD2; border-radius: 10px; padding: 10px 12px; background: #FFFFFF; break-inside: avoid; box-shadow:0 1px 0 rgba(15,27,45,.02); }
.path-card .head { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; }
.path-card h3 { font-size: 11.2pt; line-height: 1.2; color: #102038; margin: 0 0 4px; }
.path-card .meta { font-size: 6.4pt; color: #B85C1C; font-weight: 800; letter-spacing: 0.8px; text-transform: uppercase; }
.path-card .block { margin-top: 7px; }
.path-card .block .lbl { font-size: 6.2pt; color: #6B7788; letter-spacing: 0.9px; text-transform: uppercase; font-weight: 800; margin-bottom: 2px; }
.path-card .block .val { font-size: 7.6pt; color: #415066; line-height: 1.5; }
.avoid-card { background: #FDF5F5; border: 1px solid #F0D6D6; border-radius: 12px; padding: 14px 16px; min-height: 100%; }
.avoid-card h3 { font-size: 11pt; color: #A33A3A; margin: 0 0 8px; }
.avoid-card .lbl { font-size: 6.3pt; color: #B04A4A; letter-spacing: 0.9px; text-transform: uppercase; font-weight: 800; margin-bottom: 4px; }
.avoid-card .txt { font-size: 7.6pt; color: #556274; line-height: 1.55; }
.tagcloud { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
.tag {
  display: inline-block;
  background: #FFF4E5;
  color: #9A3412;
  border: 1px solid #FED7AA;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 6.4pt;
  font-weight: 700;
}
.deal-card { border: 1px solid #E3DDD2; border-radius: 12px; padding: 14px 16px; background: #FFFFFF; break-inside: avoid; box-shadow:0 1px 0 rgba(15,27,45,.02); }
.deal-card h3 { font-size: 14pt; color: #102038; margin: 0 0 6px; line-height: 1.2; letter-spacing:-0.2px; }
.deal-card .next { background: #FFF6E8; border: 1px solid #F2D7AE; border-left: 4px solid #D08A2E; border-radius: 9px; padding: 10px 12px; font-size: 7.7pt; color: #6F3A12; line-height:1.5; }
.channel { display: flex; gap: 7px; align-items: flex-start; border: 1px solid #E6E1D6; border-radius: 7px; padding: 7px 8px; background: #FFFFFF; }
.channel .txt { font-size: 7.2pt; line-height: 1.3; color: #374151; }
.cta {
  background: linear-gradient(135deg, #0F1F34 0%, #183456 100%);
  border-radius: 14px;
  padding: 20px 22px;
  color: #FFFFFF;
  border: 1px solid #29466B;
  box-shadow: 0 8px 20px rgba(14,28,49,0.10);
}
.cta .kicker { color: #E7C06A; font-size: 6.8pt; letter-spacing: 1.8px; text-transform: uppercase; font-weight: 800; }
.cta h2 { font-family: Georgia, serif; color: #F3DFA0; font-size: 20pt; line-height: 1.12; margin: 6px 0 8px; letter-spacing:-0.2px; }
.cta p { color: #D5E0EC; font-size: 8.3pt; line-height:1.55; }
.btn { display: inline-block; background: #D0832A; color: #FFFFFF; padding: 9px 16px; border-radius: 8px; font-size: 8pt; font-weight: 800; letter-spacing: 0.4px; margin-top: 8px; box-shadow:0 2px 0 rgba(0,0,0,0.08); }
.rev-title { font-family: Georgia, serif; color: #C2410C; font-size: 26pt; line-height: 1.05; margin: 0 0 4px; letter-spacing: -0.5px; }
.rev-sub { font-size: 7.6pt; color: #6B7280; margin-bottom: 12px; }
.rev-section { margin: 12px 0; }
.rev-section h3 { font-family: Georgia, serif; color: #C2410C; font-size: 13pt; margin: 0 0 6px; }
.footer-note { font-size: 6.4pt; color: #6B7280; line-height: 1.4; }
.kicker-line { font-size: 6.4pt; letter-spacing: 1.4px; text-transform: uppercase; color: #B45309; font-weight: 800; }
`;

// Redesign theme: warm editorial layout from "Career Counseling Report – Redesign".
// Append-only overrides keep existing markup stable while restyling every page.
export const DOSSIER_REDESIGN_CSS = String.raw`
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
@page{size:794px 1123px;margin:0}
html,body{background:#F7F5EF!important;color:#1B1F23!important;font-family:Inter,"Segoe UI",Arial,sans-serif!important;font-size:10pt!important;line-height:1.5!important}
.sv-dossier-root{background:#F7F5EF!important}
.dossier-page{background:#F7F5EF!important;color:#1B1F23!important;padding:14mm 14mm 13mm!important;width:210mm!important}
.dossier-page.first{padding:12mm 13mm 11mm!important}
.dossier-page.first .card{padding:12px 16px!important;margin:8px 0!important}
.dossier-page::before{content:none!important;background:none!important}
.dossier-page + .dossier-page{border-top:0!important}
.page-header,.page-footer{color:#4B5563!important;font-size:7pt!important;letter-spacing:1px!important;border-color:#DDD8CB!important}
.page-header{top:7mm!important;border-bottom:1px solid #DDD8CB!important}
.page-footer{bottom:7mm!important;border-top:1px solid #DDD8CB!important}
.card,.path-card,.avoid-card,.deal-card,.phase,.stat,.trap-card{background:#FFFFFF!important;border:1px solid #DDD8CB!important;border-radius:12px!important;box-shadow:none!important}
.card{padding:16px 18px!important}
.soft-cream,.soft-green,.soft-amber,.soft-yellow,.soft-pink,.soft-grey,.soft-olive,.soft-blue{background:#FFFFFF!important;border:1px solid #DDD8CB!important;border-radius:12px!important;box-shadow:none!important}
.soft-green{background:#EEF4F2!important}
.hero{background:#F7F5EF!important;border:1px solid #DDD8CB!important;border-radius:12px!important;box-shadow:none!important;padding:20px 22px!important}
.hero::before,.hero::after{display:none!important}
.hero .meta{color:#4B5563!important;letter-spacing:1px!important}
.hero .kicker{color:#0F6B63!important;letter-spacing:1.4px!important}
.hero h1{font-family:"Space Grotesk","Segoe UI",sans-serif!important;color:#1B1F23!important;font-size:34pt!important;line-height:1.05!important;font-weight:700!important}
.hero .name{color:#1B1F23!important}
.hero .sub{color:#4B5563!important}
.hero-stats,.hero .stats{display:grid!important;grid-template-columns:1fr 1fr!important;gap:12px!important;margin-top:2px!important}
.hero-stats .stat,.hero .stats .stat{display:flex!important;flex-direction:column!important;justify-content:space-between!important}
.stat{background:#FFFFFF!important;border:1px solid #DDD8CB!important;padding:10px 12px!important}
.stat .label,.stat .note,.stat .sub{color:#4B5563!important}
.stat .value{color:#1B1F23!important;font-family:"Space Grotesk","Segoe UI",sans-serif!important}
.module-title,.serif-h,.path-card h3,.deal-card h3,.avoid-card h3,.cta h2{font-family:"Space Grotesk","Segoe UI",sans-serif!important;color:#1B1F23!important}
.eyebrow{color:#9A3412!important;letter-spacing:1.4px!important}
.eyebrow::before{background:#9A3412!important}
.kicker,.kicker-line{color:#0F6B63!important;letter-spacing:1.1px!important}
.gold-header{background:transparent!important;border-bottom:1px solid #DDD8CB!important;padding-bottom:8px!important}
.gold-header .brand{color:#1B1F23!important;font-family:"Space Grotesk","Segoe UI",sans-serif!important}
.gold-header .kicker{color:#0F6B63!important;letter-spacing:1.4px!important}
.gold-header .who{color:#4B5563!important}
.pill{border-radius:999px!important;font-weight:600!important}
.pill-orange{background:#FBEFE6!important;color:#9A3412!important;border-color:#EBCDB8!important}
.pill-green{background:#EEF4F2!important;color:#0F6B63!important;border-color:#CFE0DB!important}
.pill-navy,.pill-gold,.pill-grey{background:#F1EFE8!important;color:#3F3F3F!important;border-color:#DDD8CB!important}
.path-card .meta{color:#0F6B63!important}
.path-card .block .lbl{color:#4B5563!important;letter-spacing:1px!important}
.path-card .block .val{color:#1B1F23!important}
.avoid-card{background:#FFFFFF!important;border-color:#DDD8CB!important}
.avoid-card h3{color:#9A3412!important}
.avoid-card .lbl{color:#9A3412!important}
.avoid-card .txt{color:#1B1F23!important}
.tag{background:#F1EFE8!important;border:1px solid #DDD8CB!important;color:#1B1F23!important}
.chip{border-radius:999px!important}
.chip-green{background:#EEF4F2!important;color:#0F6B63!important;border-color:#CFE0DB!important}
.chip-amber{background:#FBEFE6!important;color:#9A3412!important;border-color:#EBCDB8!important}
.chip-red{background:#FBEAEA!important;color:#9A3412!important;border-color:#F0D0D0!important}
.cta{background:#EEF4F2!important;border:1px solid #DDD8CB!important;border-radius:12px!important;padding:18px 20px!important;box-shadow:none!important}
.cta .kicker{color:#0F6B63!important}
.cta h2{color:#1B1F23!important;font-size:20pt!important}
.cta p,.cta p[style]{color:#4B5563!important}
.cta .btn{background:#0F6B63!important;color:#FFFFFF!important;border-radius:8px!important}
.num{background:#0F6B63!important;color:#FFFFFF!important}
.phase{background:#FFFFFF!important}
.phase .h{color:#1B1F23!important}
.deal-card .next{background:#F7F5EF!important;border-color:#DDD8CB!important;border-left-color:#0F6B63!important}
.btn{background:#0F6B63!important}
table.tbl th{background:#F1EFE8!important;color:#4B5563!important;border-color:#DDD8CB!important}
table.tbl td{border-color:#DDD8CB!important;color:#1B1F23!important}
a{color:#0F6B63!important}
`;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === 'object' ? (value as AnyRecord) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function para(value: unknown): string {
  return esc(value).replace(/\n/g, '<br>');
}

function cleanText(value: unknown): string {
  let text = String(value ?? '')
    .replace(/\r/g, '')
    .replace(/\\\$/g, '$')
    .replace(/\bOption\s+[A-D]\b\s*[:\-–—]?\s*/gi, '')
    .replace(/\b(CATEGORY|MODE)_[A-Z0-9_]+\b/g, '')
    .replace(/\bMobile-First\b/gi, 'phone-based')
    .replace(/\bStrategic Entrepreneur\b/gi, 'enterprising + investigative answer pattern')
    .replace(/\bTech Founder\b/gi, 'technical builder interest')
    .replace(/\bBig Picture Global\b/gi, 'whole-picture first')
    .replace(/\bOptions Explorer\b/gi, 'compares options before deciding')
    .replace(/\bVAK\b/gi, 'learning preference')
    .replace(/3x\s+zyada\s+tezi\s+se/gi, 'practical practice se')
    .replace(/\b3x\s+faster\b/gi, 'faster with practice')
    .replace(/Pressure Endurance\s*&\s*Recovery/gi, 'Persistence under pressure (self-reported)')
    .replace(/Your pressure response is a genuine asset\.?/gi, 'Your Q16 story describes how you coped; this is self-reported, not a score.')
    .replace(/a clear natural role shown across your answers/gi, 'interests that appear across your answers (self-reported)')
    .replace(/You learn fastest through the visual channel/gi, 'You reported a preference for visual learning (Q05 self-report)')
    .replace(/Your strongest behavioural signal is practical drive/gi, 'Your answers suggest a practical-execution preference (Q12/Q20 self-report)')
    .replace(/Your strongest behavioural signal is ([a-z /-]+);/gi, 'Your answers suggest a self-reported pattern of $1;')
    .replace(/Motivation fades when results are not immediate/gi, 'You reported that momentum can drop when results are not immediate (Q13/Q07 self-report)')
    .replace(/The inner voice worries about what family and society will say/gi, 'Your Q25 answer mentions worry about family and social opinion')
    .replace(/Every challenge in your past was never a sign of low capability[^.]*\./gi, 'Some past challenges may not reflect low capability; they can also reflect a mismatch between your self-reported interests and the environment (Q01, Q13, Q16, Q20).')
    .replace(/Provides clear milestones, mentorship accountability, and direct international earning\.?/gi, 'A marketplace profile can connect you with buyers; mentorship, accountability, and international earnings are not guaranteed.')
    .replace(/works seamlessly even on mobile/gi, 'can be done on a phone if the workflow is chosen for it')
    .replace(/your natural EI wiring and conventional expectations/gi, 'a possible mismatch between your self-reported interests and the environment')
    .replace(/\bEI wiring\b/gi, 'self-reported interest pattern')
    .replace(/\bwiring\b/gi, 'answer pattern (self-reported)')
    .replace(/instead of asking you to perform a personality that drains you/gi, 'instead of asking you to imitate a style that drains you')
    .replace(/Your strongest RIASEC signal is/gi, 'Your self-reported interest code is')
    .replace(/your learning channel is visual/gi, 'your self-reported learning preference is visual (Q05)')
    .replace(/Self-reported pressure response:\s*"[^"]*"\s*\|\s*self-reported recovery:\s*"[^"]*"/gi, 'Self-reported pressure story (not a score)')
    .replace(/A phone-first setup limits heavy software/gi, 'Heavy software may not run on the current device; confirm access before choosing that path')
    .replace(/Limited digital resources/gi, 'Resource details not fully captured')
    .replace(/\bUSD\/PKR\b/gi, 'international/local')
    .replace(/\bPKR\b/gi, 'local currency')
    .replace(/\s+/g, ' ')
    .trim();
  // drop obvious garbled tokens
  text = text.replace(/\bSman\s+kapasiduniya[^\n.]*[.…]?/gi, '').trim();
  return text;
}

function dedupeSentences(value: unknown, max = 4): string[] {
  const raw = cleanText(value);
  if (!raw) return [];
  const parts = raw
    .split(/(?<=[.!?؟])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const key = p.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(p);
    if (out.length >= max) break;
  }
  return out;
}

function clip(value: unknown, limit = 800): string {
  const text = cleanText(value);
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  let safe = (lastSpace > 0 ? cut.slice(0, lastSpace) : cut).trim();
  safe = safe
    .replace(/[\s,;:.\-—]+$/g, '')
    .replace(/\b(and|or|but|so|if|because|with|for|to|of|a|an|the|this|is|are|was|were|your|you)\s*$/i, '')
    .trim();
  return `${safe}…`;
}

function firstSentence(value: unknown): string {
  const text = cleanText(value);
  const match = text.match(/^.*?[.!?](?=\s|$)/);
  return (match ? match[0] : text).trim();
}

const Q_TOPICS: Record<string, string> = {
  Q01: 'identity', Q02: 'flow', Q03: 'vision', Q04: 'control', Q05: 'processing',
  Q06: 'aptitude', Q07: 'options vs procedures', Q08: 'self-taught proof', Q09: 'expression',
  Q10: 'people vs systems', Q11: 'archetype', Q12: 'energy', Q13: 'routine',
  Q14: 'crisis response', Q15: 'criticism', Q16: 'grit story', Q17: 'execution',
  Q18: 'people handling', Q19: 'core strength', Q20: 'execution proof', Q21: 'income urgency',
  Q22: 'risk vs stability', Q23: 'daily time', Q24: 'device/environment',
  Q25: 'limiting belief', Q26: 'boundary', Q27: 'ground reality',
};

function qList(ids: string[]): string {
  return ids.map((id) => `${id} (${Q_TOPICS[id] || 'answer'})`).join(', ');
}

function inferGender(name: string, metaGender?: string): 'female' | 'male' | 'neutral' {
  if (metaGender === 'female' || metaGender === 'male') return metaGender;
  const n = (name || '').toLowerCase();
  if (/(faiza|ayesha|zainab|fatima|maryam|sana|hina|iqra|mahnoor|noor|bisma|aliza|mehwish|laiba|anum|rabia)\b/.test(n)) return 'female';
  return 'neutral';
}

function g(gender: 'female' | 'male' | 'neutral', fem: string, masc: string, neutral = masc): string {
  if (gender === 'female') return fem;
  if (gender === 'male') return masc;
  return neutral;
}

function ul(items: unknown[], cls = ''): string {
  return `<ul class="bullet-list ${cls}">${items
    .map((item) => `<li>${para(item)}</li>`)
    .join('')}</ul>`;
}

function leadLi(text: unknown): string {
  const raw = String(text ?? '');
  const colon = raw.indexOf(':');
  if (colon > 0 && colon <= 90) {
    const lead = raw.slice(0, colon);
    const rest = raw.slice(colon + 1).trim();
    if (rest) return `<li><strong>${esc(lead)}:</strong> ${para(rest)}</li>`;
  }
  return `<li>${para(raw)}</li>`;
}

function leadPara(text: unknown): string {
  const raw = String(text ?? '');
  const colon = raw.indexOf(':');
  if (colon > 0 && colon <= 90) {
    const lead = raw.slice(0, colon);
    const rest = raw.slice(colon + 1).trim();
    if (rest) return `<p><strong>${esc(lead)}:</strong> ${para(rest)}</p>`;
  }
  return `<p>${para(raw)}</p>`;
}

function intValue(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function num(value: unknown): string {
  return intValue(value).toLocaleString('en-US');
}

function prettyDate(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function statusChip(status: unknown): string {
  const value = String(status ?? '').trim().toLowerCase();
  if (['aligned', 'strong', 'high'].includes(value)) {
    return `<span class="chip chip-green">${esc(status)}</span>`;
  }
  if (['gap', 'watch', 'medium', 'caution'].includes(value)) {
    return `<span class="chip chip-amber">${esc(status)}</span>`;
  }
  return `<span class="chip chip-red">${esc(status)}</span>`;
}

function bars(dimensions: DossierDimensions): string {
  return Object.entries(dimensions)
    .map(([key, item]) => {
      const score = Math.max(0, Math.min(100, intValue(item.score)));
      const label =
        item.label?.en ||
        key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
      const color = score >= 70 ? '#C2661B' : score >= 45 ? '#D9A441' : '#B42318';
      return `<div class="bar-row" style="grid-template-columns:104px 1fr 34px">
        <div class="bar-label">${esc(label)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${score}%;background:${color}"></div></div>
        <div class="bar-value">${score}%</div>
      </div>`;
    })
    .join('');
}

function fallbackIdeaDimensions(
  m1: AnyRecord,
  m2: AnyRecord,
  m4: AnyRecord,
  m5: AnyRecord
): DossierDimensions {
  const rows = asArray(m2.evidenceRows).map(asRecord);
  const alignedScore = rows.length
    ? Math.round(
        (rows.reduce((sum, row) => {
          const status = String(row.status ?? '').toLowerCase();
          return sum + (status === 'aligned' ? 100 : status === 'caution' ? 55 : 20);
        }, 0) /
          rows.length)
      )
    : intValue(m1.scorePercent);
  const consistency = intValue(m2.observedConsistency);
  const unitEconomics = asRecord(m4.unitEconomics);
  const margin = intValue(unitEconomics.grossMarginPercent) || 62;
  const halfLife = intValue(m5.capitalHalfLifeDays);
  const runwayScore = halfLife
    ? Math.max(20, Math.min(94, Math.round(halfLife * 1.6)))
    : 52;

  return {
    customer_proof: {
      score: alignedScore,
      label: { en: 'Customer & Paying Proof', roman: 'Customer aur Paying Proof' },
      note: {
        en: 'Paid buyer evidence matters more than verbal encouragement.',
        roman: 'Zubani haan se zyada paid buyer ka saboot ahem hai.',
      },
    },
    founder_execution: {
      score: consistency,
      label: { en: 'Founder Execution', roman: 'Founder Execution' },
      note: {
        en: 'Observed follow-through is the strongest predictor of execution.',
        roman: 'Observed follow-through hi execution ka asli pata deta hai.',
      },
    },
    market_timing: {
      score: Math.max(45, Math.min(94, intValue(m1.scorePercent) + 5)),
      label: { en: 'Market Timing', roman: 'Market Timing' },
      note: {
        en: 'Demand timing is usable only when paired with fast buyer feedback.',
        roman: 'Demand timing ka faida tab hai jab buyer feedback tez ho.',
      },
    },
    unit_economics: {
      score: Math.min(96, Math.max(25, margin)),
      label: { en: 'Unit Economics', roman: 'Unit Economics' },
      note: {
        en: 'Margin must survive acquisition cost and refunds.',
        roman: 'Margin ko acquisition cost aur returns ke baad bachna chahiye.',
      },
    },
    capital_runway: {
      score: runwayScore,
      label: { en: 'Capital & Runway', roman: 'Capital aur Runway' },
      note: {
        en: 'Capital and runway decide whether the idea survives long enough to prove demand.',
        roman: 'Capital aur runway decide karte hain ke idea demand prove karne tak zinda rahega ya nahi.',
      },
    },
  };
}

function goldHeader(meta: DossierMeta): string {
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = meta.sessionId || generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  return `
    <div class="gold-header">
      <div>
        <div class="brand">Smart Vision AI <span style="color:#B45309">—</span> Smart Learning Institute</div>
        <div class="kicker">Executive AI Systems &amp; Growth Blueprint</div>
      </div>
      <div class="who">
        <strong style="color:#0E1B2E">${esc(meta.userName)}</strong> · ${esc(meta.city)}<br>
        Session: ${esc(session)}<br>
        Generated: ${esc(generated)}
      </div>
    </div>
  `;
}

function pageShell(
  content: string,
  pageNum: number,
  totalPages: number,
  meta: DossierMeta,
  mode: 'career' | 'idea',
  extraClass = ''
): string {
  const headerLeft =
    mode === 'career'
      ? 'Smart Vision AI · Career Counseling Dossier'
      : 'Smart Vision AI · Idea Validation Dossier';
  const footerLeft =
    mode === 'career'
      ? 'Confidential · Personalized Counseling Report'
      : 'Confidential · Idea Validation Report';
  const session = meta.sessionId || (meta.generatedAt || '').slice(0, 10);
  return `<section class="dossier-page ${extraClass}">
    <div class="page-header sv-print-hide"><span>${headerLeft}</span><span>Session ${esc(session)}</span></div>
    ${content}
    <div class="page-footer sv-print-hide"><span>${footerLeft}</span><span>Page ${pageNum} of ${totalPages}</span></div>
  </section>`;
}

function cssEsc(value: string): string {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function printPageCss(
  mode: 'career' | 'idea',
  session: string,
  name: string,
  fullBleedFirst: boolean
): string {
  const headerLeft =
    mode === 'career'
      ? `SMART VISION AI · CAREER COUNSELING DOSSIER · SESSION ${session.toUpperCase()}`
      : 'SMART VISION AI · IDEA VALIDATION DOSSIER';
  const headerRight =
    mode === 'career' ? name.toUpperCase() : `SESSION ${session.toUpperCase()}`;
  const footerLeft =
    mode === 'career'
      ? 'CONFIDENTIAL · PERSONALIZED COUNSELING REPORT'
      : 'CONFIDENTIAL · IDEA VALIDATION REPORT';
  const box =
    'font-family:Inter,Arial,sans-serif;font-size:7pt;letter-spacing:1px;color:#6E7C90;';
  const firstRules = fullBleedFirst
    ? '@page:first{margin:0;@top-left{content:none}@top-right{content:none}@bottom-left{content:none}@bottom-right{content:none}}'
    : '';
  return `<style>
@page{size:A4;margin:4mm 11mm 6mm;
  @top-left{content:"${cssEsc(headerLeft)}";${box}}
  @top-right{content:"${cssEsc(headerRight)}";${box}}
  @bottom-left{content:"${cssEsc(footerLeft)}";${box}}
  @bottom-right{content:"Page " counter(page) " of " counter(pages);${box}}
}
${firstRules}
.dossier-page{width:100%!important;padding:0!important}
.dossier-page.first{padding:0!important}
h1,h2,h3{break-after:avoid!important}
.sv-keep,tr{break-inside:avoid!important}
thead{display:table-header-group}
@media print{.sv-print-hide{display:none!important}}
</style>`;
}

function documentShell(
  title: string,
  pages: string[],
  meta: DossierMeta,
  mode: 'career' | 'idea'
): string {
  const body = pages
    .map((content, index) =>
      pageShell(
        content,
        index + 1,
        pages.length,
        meta,
        mode,
        index === 0 ? 'first' : ''
      )
    )
    .join('');
  const session = meta.sessionId || (meta.generatedAt || '').slice(0, 10);
  const printCss = printPageCss(mode, session, String(meta.userName || ''), false);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOSSIER_CSS}</style><style>${DOSSIER_REDESIGN_CSS}</style>${printCss}</head><body><div class="sv-dossier-root">${body}</div></body></html>`;
}

function careerModule2Rows(rows: unknown[]): string {
  return rows
    .map((raw) => {
      const row = asRecord(raw);
      const alignment = String(row.alignment ?? '').trim().toLowerCase();
      const cls =
        alignment === 'aligned'
          ? 'chip-green'
          : alignment === 'watch'
            ? 'chip-amber'
            : 'chip-red';
      return `<tr><td>${para(firstSentence(row.claim))}</td><td>${para(
        firstSentence(row.observedTrait)
      )}</td><td><span class="chip ${cls}">${esc(
        String(row.alignment || 'Watch').toUpperCase()
      )}</span></td></tr>`;
    })
    .join('');
}

export function buildCareerDossierHtml(
  fullReport: FullCareerDiagnosticReport,
  modules: CareerEightModuleLangContent,
  meta: DossierMeta
): string {
  const fr = asRecord(fullReport);
  const report = asRecord(modules);
  const m1 = asRecord(report.module1);
  const m2 = asRecord(report.module2);
  const m3 = asRecord(report.module3);
  const m4 = asRecord(report.module4);
  const m5 = asRecord(report.module5);
  const m6 = asRecord(report.module6);
  const m7 = asRecord(report.module7);
  const m8 = asRecord(report.module8);
  const p1 = asRecord(fr.page_1_personality_and_nlp);
  const p2 = asRecord(fr.page_2_positive_strengths_and_cognitive_dna);
  const p3 = asRecord(fr.page_3_career_fit_vs_mismatch);
  const p4 = asRecord(fr.page_4_six_month_roadmap_and_earning);

  const name = String((meta as any)?.userName || (report as any)?.user?.fullName || 'Student');
  const city = meta.city || '';
  const first = name.split(' ')[0] || name;
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = meta.sessionId || generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  const edition = meta.edition || 'ENGLISH EDITION';

  const primaryMatch = intValue(m3.primaryMatchPercent);
  const resource = asRecord((fr as any).resource_profile);
  const resourceLabel = cleanText(resource.label_en);
  const deviceRaw = cleanText(
    resourceLabel ||
      m1.deviceCalibrationNote ||
      m6.deviceCalibration ||
      (meta as any).device ||
      'Resource access not confirmed (missing/unclear answer)'
  );
  const mobile = /smartphone only|mobile-only|sirf smartphone|sirf mobile|phone-only/i.test(deviceRaw);
  const deviceNote = resourceLabel
    ? `Device/resources: ${resourceLabel}`
    : /not confirmed|missing|ghair wazeh|tasdeeq nahi/i.test(deviceRaw)
      ? 'Device/resources: not fully confirmed'
      : mobile
        ? 'Device/resources: phone-based (self-reported)'
        : /laptop|pc|computer/i.test(deviceRaw)
          ? 'Device/resources: laptop/PC access reported'
          : 'Device/resources: not captured';
  const internetNote = resource.internet_available === true
    ? 'Internet: reported available'
    : resource.internet_available === false
      ? 'Internet: reported unavailable'
      : 'Internet: not captured (unknown, not treated as unavailable)';
  const primary = cleanText(m3.primaryTrackTitle || '');
  const rec = asRecord(p4.smart_learning_recommendation || p4.primary_recommendation);
  const dealLabel = cleanText(rec.primary_deal || primary);
  const tags = asArray(rec.specific_courses_to_focus || rec.required_courses).slice(0, 3).map(cleanText).filter(Boolean);
  const courseMap = asArray(rec.course_skill_map).map((raw) => asRecord(raw));
  const courseMapStatus = cleanText(rec.course_mapping_status) || 'not_verified';
  const courseMapText = courseMap.map((m) => cleanText(m.module)).filter(Boolean).join(', ');
  const verification = asArray(rec.verification_required).map(cleanText).filter(Boolean);
  const alternatives = asArray(rec.alternatives).map(cleanText).filter(Boolean);
  const affiliation = cleanText(rec.affiliation_disclosure);
  const noCourse = cleanText(rec.no_course_option);
  const hours = cleanText(m6.dailyHoursLabel || (meta as any).dailyHours || '1-2 focused hours daily');
  const capacityValue = (() => {
    const text = cleanText(hours);
    const range = text.match(/(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)/i);
    if (range) return `${range[1]}-${range[2]} hrs`;
    const plus = text.match(/(\d+(?:\.\d+)?)\s*(?:or more|\+)/i);
    if (plus) return `${plus[1]}+ hrs`;
    const single = text.match(/(\d+(?:\.\d+)?)\s*(?:hour|hr)/i);
    if (single) return `${single[1]} hrs`;
    return text.split(/\s+/).slice(0, 3).join(' ') || 'Not set';
  })();

  // Documented evidence policy (see careerScoring.ts): capability is career-specific.
  const activityBlob = JSON.stringify({ m2, p4 }).toLowerCase();
  const activityEvidence: ActivityEvidence = {
    learning: /q08/.test(activityBlob),
    planning: /q16/.test(activityBlob),
    creativeProject: /q20/.test(activityBlob),
    attendanceOutcome: /attendance/.test(activityBlob),
    analyticsDescribed: false,
    schedulingEvidence: false,
    verifiedPortfolio: false,
    demonstratedCompetency: false,
  };
  const correctCareer = (raw: unknown): Record<string, any> => {
    const career = { ...asRecord(raw) };
    const b = asRecord(career.score_breakdown);
    const domain = careerDomain(cleanText(career.career_title));
    const capability = computeCapability(domain, activityEvidence);
    const breakdown = normalizeBreakdown(
      {
        interest: intValue(b.interest),
        constraints: intValue(b.constraints),
        skill_access: intValue(b.skill_access),
        market: intValue(b.market),
        future: intValue(b.future),
      },
      capability.score
    );
    return {
      ...career,
      score_breakdown: breakdown,
      match_percentage: `${computeAlignment(breakdown)}%`,
      capability_status: capability.status,
      capability_basis: capability.basis,
      career_domain: domain,
    };
  };
  const topCareers = asArray(p3.top_3_careers)
    .map((raw) => correctCareer(raw))
    .sort((a, b) => intValue(b.match_percentage) - intValue(a.match_percentage))
    .slice(0, 5);
  const answerAudit = asRecord(p3.answer_audit);
  const hasAudit = Object.keys(answerAudit).length > 0;
  const missingAnswers = asArray(answerAudit.missing).length;
  const answeredCount = hasAudit ? Math.max(0, 27 - missingAnswers) : 0;
  const answerStat = hasAudit ? `${answeredCount}/27` : 'Not captured';
  const unknownStat = hasAudit ? `${missingAnswers}` : '—';
  const rawValidation = asRecord(answerAudit.raw_validation);
  const rawAvailable = Boolean(rawValidation.available);
  const rawFound = Number(rawValidation.found || 0) || 0;
  const q26Present = Boolean(rawValidation.q26_present);
  const q26Excerpt = cleanText(rawValidation.q26_raw_excerpt);
  const q26Audit = asRecord(rawValidation.q26_audit);
  const q26Hash = cleanText(q26Audit.answer_hash);
  const rawCheckLine = hasAudit
    ? (rawAvailable
        ? `Answer record: ${rawFound}/27 answer IDs found; Q26 ${q26Present ? 'present and used in analysis' : 'missing'}. Independent verification: pending (original submission record not available in this export).`
        : `Answer record: ${Number(rawValidation.status_recorded || answeredCount)}/27 entries recorded; the original submission record is not available in this export, so Q26 cannot be independently verified.`)
    : 'Answer record: not available in this export.';
  const unknownFields = asArray(resource.unknown_fields).map(cleanText).filter(Boolean);
  const resourceCompleteness = resource.completeness === 'complete'
    ? 'complete'
    : unknownFields.length
      ? `partially known (${unknownFields.length} optional field${unknownFields.length === 1 ? '' : 's'} unknown: ${unknownFields.join(', ')})`
      : 'not captured';
  const topScore = topCareers.length
    ? cleanText(asRecord(topCareers[0]).match_percentage)
    : `${primaryMatch}%`;
  const reconsider = asArray(p3.careers_to_reconsider).slice(0, 4);
  const wnt = asRecord(p3.what_not_to_do);
  const avoidJobs = asArray(wnt.avoid_jobs_and_fields).map(cleanText).filter(Boolean).slice(0, 6);
  const avoidDegrees = cleanText(wnt.avoid_degrees_and_colleges);
  const avoidWhy = cleanText(wnt.why_they_drain_you);
  const strengths = asArray(m1.coreStrengths).map(cleanText).filter(Boolean).slice(0, 3);
  const blind = asArray(m1.blindSpots).map(cleanText).filter(Boolean).slice(0, 2);
  const vak = asRecord(p1.vak_sensory_profile);
  const dna = asRecord(p2.cognitive_dna);
  const mb = asRecord(p4.mental_block_breaker);
  const plan = asRecord(p4.six_month_action_plan);
  const ik = asRecord(p4.ikigai_and_learning_strategy);
  const gapProfile = asRecord(ik.skill_gap);
  const gapRequired = asArray(gapProfile.required_skills).map(cleanText).filter(Boolean);
  const gapDemonstrated = asArray(gapProfile.demonstrated_skills).map(cleanText).filter(Boolean);
  const gapSelfReported = cleanText(gapProfile.self_reported_skills);
  const gapUnverified = asArray(gapProfile.unverified_skills).map(cleanText).filter(Boolean);
  const gapPriority = asArray(gapProfile.priority_gaps).map(cleanText).filter(Boolean);
  const gapClassification = asArray((gapProfile.skill_classification as unknown[]) || []).map(asRecord);
  const fullAnswerByQid: Record<string, string> = {};
  asArray(m2.evidenceRows).forEach((raw) => {
    const row = asRecord(raw);
    const qid = cleanText(row.question_id);
    const text = cleanText(row.observedTrait);
    if (qid && text.length > 60 && !fullAnswerByQid[qid]) fullAnswerByQid[qid] = text;
  });
  const repairedClassification = gapClassification.map((raw) => {
    const entry = { ...asRecord(raw) };
    const skill = cleanText(entry.skill);
    const qid = cleanText(entry.evidence_id);
    let status = cleanText(entry.status);
    let excerpt = cleanText(entry.evidence_excerpt);
    if (/analytic/i.test(skill)) {
      status = 'unverified (no metrics or analysis described)';
      excerpt = '';
    } else if (/schedul/i.test(skill)) {
      status = 'unverified (no scheduling tool or execution evidence)';
      excerpt = '';
    }
    if (excerpt) {
      excerpt = repairExcerpt(excerpt, fullAnswerByQid[qid]);
    }
    return { ...entry, status, evidence_excerpt: excerpt };
  });
  const repairQidText = (text: string): string => {
    const m = String(text || '').match(/^(Q\d\d)\s*[:·-]\s*([\s\S]*)$/);
    if (!m) return text;
    return `${m[1]}: ${repairExcerpt(m[2], fullAnswerByQid[m[1]])}`;
  };
  const gapDemonstratedSafe = gapDemonstrated.map(repairQidText);
  const gapBackground = asArray(gapProfile.background_info).map(cleanText).filter(Boolean);
  const gapBackgroundSafe = gapBackground.map(repairQidText);
  const gapAssignments = asArray(gapProfile.practice_assignments).map(cleanText).filter(Boolean).slice(0, 3);
  const gapPortfolio = asArray(gapProfile.portfolio_deliverables).map(cleanText).filter(Boolean).slice(0, 3);
  const gapItems = asArray(gapProfile.skill_gaps).map(cleanText).filter(Boolean).slice(0, 2);
  const gapActions = asArray(gapProfile.priority_actions).map(cleanText).filter(Boolean).slice(0, 1);
  const gapService = cleanText(gapProfile.service_selected);
  const gapServiceBasis = cleanText(gapProfile.service_selection_basis);
  const courseProvisional = cleanText(rec.provisional_label)
    || 'Provisional learning option — verification required before paying or enrolling.';
  const coreVerdict = dedupeSentences(p1.archetype_three_line_summary, 1).join(' ') || cleanText(p1.archetype_three_line_summary);
  const verdictText = coreVerdict.toLowerCase().startsWith(first.toLowerCase())
    ? coreVerdict.slice(first.length).replace(/^[\s,;:—–-]+/, '')
    : coreVerdict;

  const sensory = cleanText(vak.dominant_channel || 'Visual / Auditory / Kinesthetic');
  const thinking = cleanText(dna.thinking_style || (primary ? `${primary} mindset` : 'Practical thinker'));
  const badge = `${sensory.split(' ')[0]} + ${thinking.split(' ').slice(0, 3).join(' ')}`.slice(0, 60);
  const isWah = /(wah cantt|wah|taxila|hassan abdal|hasan abdal)/i.test(city);
  const ctaPlace = isWah ? 'Smart Learning Institute · Wah Cantt, Barrier No. 3, Ahmad Nagar Stop' : 'Online Zoom / WhatsApp 1-on-1 Strategy Session';

  const CARD = 'background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;gap:5px;margin:0';
  const LABEL = 'font-size:11px;letter-spacing:2px;font-weight:600;color:#0E7C7B';
  const H1 = "margin:0;font-family:'Space Grotesk',sans-serif;font-size:24px;line-height:1.1;font-weight:700;color:#14213D";
  const P = 'margin:0;color:#475569';
  const PV = 'margin:0;color:#14213D';
  const SHEET = 'width:100%!important;box-sizing:border-box!important;padding:0!important;background:#FBFAF7!important;color:#14213D!important;font-family:Inter,sans-serif!important;font-size:12px!important;line-height:1.5!important;display:flex!important;flex-direction:column!important;gap:2px!important;overflow:visible!important;position:relative!important';
  const SHEET_COVER = 'width:100%!important;height:297mm!important;box-sizing:border-box!important;padding:0!important;background:#FBFAF7!important;color:#14213D!important;font-family:Inter,sans-serif!important;font-size:12px!important;line-height:1.5!important;display:flex!important;flex-direction:column!important;gap:0!important;overflow:hidden!important';

  const pageHeader = `<div class="sv-print-hide" style="flex:0 0 auto;display:flex;justify-content:space-between;font-size:10px;letter-spacing:1.5px;color:#475569"><span>SMART VISION AI · CAREER COUNSELING DOSSIER · SESSION ${esc(session.toUpperCase())}</span><span>${esc(name.toUpperCase())}</span></div>`;
  const pageFooter = (pageNum: number) => `<div class="sv-print-hide" style="position:absolute;left:48px;right:48px;bottom:14px;z-index:3;display:flex;justify-content:space-between;font-size:10px;letter-spacing:1px;color:#475569;border-top:1px solid #D9DEE7;padding-top:10px;background:#FBFAF7"><span>CONFIDENTIAL · PERSONALIZED COUNSELING REPORT</span><span>PAGE ${pageNum} OF 5</span></div>`;
  const sheet = (content: string, pageNum: number, extraStyle = '') => `<section class="dossier-page career-sheet" style="${SHEET}${extraStyle}">${pageHeader}${content}${pageFooter(pageNum)}</section>`;

  const stat = (value: unknown, label: string) => `<div style="flex:1;background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:4px"><span style="font-family:'Space Grotesk',sans-serif;font-size:30px;font-weight:700;color:#0E7C7B;line-height:1">${esc(value)}</span><span style="font-size:11px;letter-spacing:1px;font-weight:600;color:#14213D">${esc(label)}</span></div>`;

  const cover = `
    <section class="dossier-page career-sheet cover-sheet" style="${SHEET_COVER}">
      <div style="background:#14213D;color:#fff;padding:56px 56px 48px;display:flex;flex-direction:column;gap:18px;min-height:470px;box-sizing:border-box">
        <div style="font-size:11px;letter-spacing:2.5px;color:#9FD8D7;font-weight:600">SMART VISION AI · MASTER DIAGNOSTIC SYSTEM 2026</div>
        <h1 style="margin:90px 0 0;font-family:'Space Grotesk',sans-serif;font-size:56px;line-height:1.02;font-weight:700;color:#fff">Career Counseling Report</h1>
        <div style="font-family:'Space Grotesk',sans-serif;font-size:22px;font-weight:600;color:#fff">${esc(name)}${city ? ` · ${esc(city)}` : ''}</div>
        <p style="margin:0;font-size:14px;color:#CBD5E1;max-width:520px">Aap ke 27 jawabon par mabni, asaan aur practical career counseling report.</p>
        <div style="margin-top:auto;font-size:11px;letter-spacing:1px;color:#9FD8D7">SESSION: ${esc(session.toUpperCase())} · GENERATED: ${esc(generated.toUpperCase())} · ${esc(edition)}</div>
      </div>
      <div style="padding:28px 56px 32px;display:flex;flex-direction:column;gap:16px;flex:1">
        <div style="display:flex;gap:12px">
          ${stat(answerStat, 'ASSESSMENT ANSWERS')}
          ${stat(unknownStat, 'UNKNOWN ANSWERS')}
          ${stat(topScore, 'TOP CAREER ALIGNMENT')}
          ${stat(capacityValue, 'SELF-REPORTED TIME')}
        </div>
        <div style="${CARD}">
          <strong style="font-weight:600;color:#14213D">Jawabon ki wazahat</strong>
          <strong style="font-weight:600;color:#14213D">${esc(cleanText(asRecord(topCareers[0]).career_title) || primary || 'Best-fit career path')}</strong>
          <p style="${P}">Assessment completion: ${hasAudit ? `${answeredCount}/27 answers recorded; ${missingAnswers} unknown` : 'not recorded in this stored report; treated as unknown, not as negative evidence'}.</p>
          <p style="${P};font-size:9px;line-height:1.35">${esc(rawCheckLine)}</p>
          <p style="${P}">Resource information: ${esc(resourceCompleteness)}. ${esc(deviceNote)}</p>
          <p style="${P}">Assessment completion and resource-information completeness are separate. Career scores are calculated on page 3; the course recommendation is a separate decision and is not shown as a match percentage.</p>
        </div>
        <div style="background:#E8F3F3;border:1px solid #BFE0DF;border-radius:10px;padding:16px 20px;display:flex;flex-direction:column;gap:5px">
          <div style="${LABEL}">ONE-LINE CORE VERDICT</div>
          <p style="${PV}"><strong>${esc(first)}</strong> — ${para(verdictText)}</p>
        </div>
        <div style="margin-top:auto;display:flex;flex-direction:column;gap:3px;border-top:1px solid #D9DEE7;padding-top:12px">
          <span style="font-size:11px;letter-spacing:.5px;font-weight:600;color:#14213D">SMART VISION AI · SMART LEARNING INSTITUTE</span>
          <span style="font-size:9px;line-height:1.35;color:#475569">Executive AI Systems &amp; Growth Blueprint · Licensed personal blueprint · Unauthorized resale prohibited</span>
        </div>
      </div>
    </section>`;

  const sanitizeStrengthLine = (line: string): string =>
    line.replace(
      /^Creative Entrepreneur\s*:/i,
      'Reported university society project (2 event posters + Instagram content calendar):'
    );
  const strengthLines = (strengths.length ? strengths : ['Practical effort and a genuine willingness to learn.'])
    .slice(0, 3)
    .map(sanitizeStrengthLine);
  const blindLines = (blind.length ? blind : ['Focus and consistency need a weekly system.']).slice(0, 2);
  const evidenceHtml = asArray(m2.evidenceRows).slice(0, 4).map((raw) => {
    const row = asRecord(raw);
    const alignment = cleanText(row.alignment || 'Watch');
    const statusStyle = /aligned/i.test(alignment)
      ? 'background:#DCFCE7;color:#166534'
      : /watch/i.test(alignment)
        ? 'background:#FEF3C7;color:#92400E'
        : 'background:#FEE2E2;color:#991B1B';
    return `<div style="display:flex;gap:14px;align-items:flex-start;padding:9px 0;border-top:1px solid #D9DEE7">
      <div style="flex:1.1"><p style="${PV}">${para(cleanText(row.claim))}</p>${cleanText(row.question_id) ? `<div style="font-size:8px;letter-spacing:1px;color:#0E7C7B;margin-top:2px">${esc(cleanText(row.question_id))}</div>` : ''}</div>
      <div style="flex:1.2"><p style="${P}">${para(cleanText(row.observedTrait))}</p></div>
      <div style="width:70px;display:flex"><span style="align-self:flex-start;${statusStyle};font-size:11px;font-weight:600;letter-spacing:.5px;padding:2px 10px;border-radius:999px">${esc(alignment || 'Watch')}</span></div>
    </div>`;
  }).join('') || `<div style="display:flex;gap:14px;align-items:flex-start;padding:9px 0;border-top:1px solid #D9DEE7"><div style="flex:1.1"><p style="${PV}">Some answers are missing or unclear.</p></div><div style="flex:1.2"><p style="${P}">Complete them for a sharper evidence read; missing answers are not treated as negative evidence.</p></div><div style="width:70px;display:flex"><span style="align-self:flex-start;background:#FEF3C7;color:#92400E;font-size:11px;font-weight:600;letter-spacing:.5px;padding:2px 10px;border-radius:999px">Watch</span></div></div>`;

  const page2 = sheet(`
    <div style="${LABEL}">PHASE 1</div>
    <h1 style="${H1}">Answer Pattern &amp; Learning Preference</h1>
    <div style="display:flex;gap:12px;align-items:stretch">
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD}">
          <div style="${LABEL}">SELF-REPORTED LEARNING PREFERENCE</div>
          <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:15px;line-height:1.25;font-weight:600;color:#14213D">${esc(sensory)}</h3>
          <p style="${P}">${para(firstSentence(vak.learning_and_work_implication || 'Learn through demonstrations and real practice rather than theory.'))}</p>
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD}">
          <div style="${LABEL}">HOW TO READ THIS</div>
          <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:15px;line-height:1.25;font-weight:600;color:#14213D">Self-report only</h3>
          <p style="${P}">These are your own answers, not clinical scores. A two-letter code such as EI is a RIASEC interest summary from Q02/Q06/Q17, not a personality label. Missing answers stay unknown and are never counted as negative evidence.</p>
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD}">
          <div style="${LABEL}">SELF-DESCRIBED PROBLEM-SOLVING</div>
          <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:15px;line-height:1.25;font-weight:600;color:#14213D">${esc(badge)}</h3>
          <p style="${P}">${para(firstSentence(thinking))}</p>
          <p style="margin:0;color:#475569;font-size:10px">A hypothesis from self-report, not a fixed label.</p>
        </div>
      </div>
    </div>
    <div style="height:6px"></div>
    <div style="${LABEL}">PHASE 2</div>
    <h1 style="${H1}">Aap ke Jawabon ka Thos Saboot</h1>
    <p style="${P}">Evidence from your 27 answers</p>
    <div style="display:flex;gap:12px;align-items:stretch">
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="background:#F1F8F8;border:1px solid #CFE6E5;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;gap:5px">
          <div style="${LABEL}">CORE STRENGTHS (EVIDENCE)</div>
          ${strengthLines.map((line) => `<p style="${PV}">${para(cleanText(line))}</p>`).join('')}
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;gap:5px">
          <div style="font-size:11px;letter-spacing:2px;font-weight:600;color:#9A3412">BLIND SPOTS (WATCH)</div>
          ${blindLines.map((line) => `<p style="${PV}">${para(cleanText(line))}</p>`).join('')}
        </div>
      </div>
    </div>
    <p style="margin:0;color:#475569;font-size:9px">These strength and watch lines are self-reported; Q IDs mark the source answer where one is available.</p>
    <div style="background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:14px 18px;display:flex;flex-direction:column;gap:5px">
      <div style="display:flex;gap:14px;font-size:10px;letter-spacing:1.2px;font-weight:600;color:#475569;padding-bottom:6px">
        <div style="flex:1.1">AAP KA KHAYAL (SELF-IMAGE)</div>
        <div style="flex:1.2">JAWABON KA SABOOT (SUPPORTING ANSWER EVIDENCE · SELF-REPORTED)</div>
        <div style="width:70px">STATUS</div>
      </div>
      ${evidenceHtml}
    </div>
    <p style="${PV}">Missing answers are treated as unknown, never as negative evidence. "Aligned" means the answer is consistent with the student's self-description; it is not independently verified.</p>
  `, 2, ';gap:11px!important');

  const careerRanks = competitionRanks(topCareers.map((c) => intValue(asRecord(c).match_percentage)));
  const careerCards = topCareers.map((raw, index) => {
    const career = asRecord(raw);
    const b = asRecord(career.score_breakdown);
    const rankNum = careerRanks[index];
    const tied = careerRanks.filter((r) => r === rankNum).length > 1;
    const rank = `${rankNum}${tied ? '=' : ''}`;
    const rawMatch = cleanText(career.match_percentage).replace(/^match\s*/i, '');
    const match = /%/.test(rawMatch) ? rawMatch : `${rawMatch || primaryMatch}%`;
    const supporting = asArray(career.evidence_supporting || career.evidence_ids).map(cleanText).filter(Boolean);
    const contradictory = asArray(career.evidence_contradictory).map(cleanText).filter(Boolean);
    const missingEvidence = asArray(career.evidence_missing).map(cleanText).filter(Boolean);
    const evidence = [
      `Supporting narrative: ${qList(supporting) || 'none captured'}`,
      `Contradictory narrative: ${qList(contradictory) || 'none stated'}`,
      `Unknown: ${missingEvidence.join(', ') || 'none'}`,
    ].join(' · ');
    const dualNote = supporting.includes('Q13') && contradictory.includes('Q13')
      ? 'Q13 is narrative only (not a numeric input): the routine answer supports independent work only if a routine is set, and it is not part of the published Constraints formula, so it does not change the score.'
      : '';
    const serviceFocus = cleanText(career.service_focus) || 'Choose one narrow service and build three proof samples.';
    const serviceSelected = cleanText(career.service_selected);
    const serviceBasis = cleanText(career.service_selection_basis);
    const platformNote = cleanText(career.platform_note);
    const feasibility = cleanText(career.device_feasibility);
    const feasibilityNote = cleanText(career.device_feasibility_note);
    const readiness = asRecord(career.readiness);
    const practicalReadiness = cleanText(readiness.skill_readiness) || 'not yet verified';
    const readinessLine = `Interest alignment: ${match} · Current practical readiness: ${practicalReadiness} · Evidence confidence: ${cleanText(career.confidence) || 'medium'} · Immediate device feasibility: ${feasibility || 'not verified'}`;
    // Scriptwriting and hook/caption writing are smartphone-compatible; only a
    // specific tool-dependent task (e.g. heavy editing/rendering) stays laptop-required.
    const deviceTagPolicy = (text: string): string =>
      String(text || '').replace(/\[Laptop required\]/gi, (tag: string, offset: number, whole: string) => {
        const rest = whole.slice(offset + tag.length, offset + tag.length + 90).toLowerCase();
        return /\b(script|scripts|scriptwriting|hooks?|caption|likhein|write)\b/.test(rest) ? '[Phone OK]' : tag;
      });
    const milestones = deviceTagPolicy(asArray(career.earning_milestones).map(cleanText).filter(Boolean).slice(0, 3).join(' · '));
    const marketEvidence = firstSentence(career.market_note) || 'Catalogue alignment only; no dated market source attached.';
    const P_CAREER = 'margin:0;color:#14213D;font-size:9px;line-height:1.3';
    const hasBreakdown = ['interest', 'strengths', 'constraints', 'skill_access', 'market', 'future'].some((key) => intValue(b[key]) > 0);
    const capStatus = cleanText(career.capability_status);
    return `<div class="sv-keep" style="background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:6px 12px;display:flex;flex-direction:column;gap:3px;margin:0">
      <div style="display:flex;gap:12px;align-items:center">
        <span style="font-family:'Space Grotesk',sans-serif;font-size:26px;font-weight:700;color:#0E7C7B;width:34px">${esc(rank)}</span>
        <span style="font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:600;flex:1;line-height:1.25">${esc(cleanText(career.career_title))}</span>
        <span style="align-self:flex-start;background:#E8F3F3;color:#0B5E5D;font-size:10px;font-weight:600;letter-spacing:.5px;padding:2px 10px;border-radius:999px">ALIGN ${esc(match)}</span>
      </div>
      <div style="padding-left:46px;display:flex;gap:16px">
        <div style="flex:1;display:flex;flex-direction:column;gap:1px">
          <span style="font-size:9px;letter-spacing:1.1px;font-weight:600;color:#0E7C7B">SERVICE TO SELL${serviceSelected ? ` · ${esc(serviceSelected)}` : ''}</span>
          <p style="${P_CAREER};font-size:8.5px;line-height:1.25">${para(serviceFocus)}</p>
        </div>
        <div style="flex:1;display:flex;flex-direction:column;gap:1px">
          <span style="font-size:9px;letter-spacing:1.1px;font-weight:600;color:#0E7C7B">MILESTONES (NO INCOME GUARANTEE)</span>
          <p style="${P_CAREER};font-size:8.5px;line-height:1.25">${para(milestones || 'Portfolio proof, outreach, paid trial.')}</p>
        </div>
      </div>
      <div style="padding-left:46px;font-size:8px;line-height:1.3;color:#475569;display:flex;flex-direction:column;gap:1px">
        <div><strong style="color:#0E7C7B">CURRENT DEVICE:</strong> ${esc(feasibility || 'not verified')}</div>
        <div>${esc(readinessLine)}</div>
        ${hasBreakdown ? `<div>I${intValue(b.interest)}/25 · Cap${intValue(b.strengths)}/20${capStatus === 'not established' ? ' (not established)' : ''} · C${intValue(b.constraints)}/18 · A${intValue(b.skill_access)}/15 · F${intValue(b.future)}/10 adaptability · M${intValue(b.market)}/10 catalogue (not ranked) · ${esc(evidence)}</div>` : `<div>${esc(evidence)}</div>`}
        ${feasibilityNote || serviceBasis || dualNote || platformNote ? `<div style="color:#9A3412">${esc([feasibilityNote, serviceBasis, dualNote, platformNote].filter(Boolean).join(' · '))}</div>` : ''}
      </div>
    </div>`;
  }).join('') || `<div style="${CARD}"><div style="display:flex;gap:12px;align-items:center"><span style="font-family:'Space Grotesk',sans-serif;font-size:26px;font-weight:700;color:#0E7C7B;width:34px">1</span><span style="font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:600;flex:1;line-height:1.25">${esc(primary || 'Best-fit career path')}</span><span style="align-self:flex-start;background:#E8F3F3;color:#0B5E5D;font-size:11px;font-weight:600;letter-spacing:.5px;padding:2px 10px;border-radius:999px">ALIGN ${primaryMatch}%</span></div></div>`;

  const page3 = sheet(`
    <div style="${LABEL}">PHASE 3</div>
    <h1 style="${H1}">Sahi Raasta vs Ghalat Raasta</h1>
    <p style="${P}">Career Direction Alignment (not a probability of success)</p>
    <p style="margin:0;color:#475569;font-size:9px;line-height:1.35">Device tags: [Phone OK] smartphone-compatible; [Laptop required] only for a specific tool-dependent task (preliminary, not verified).</p>
    ${careerCards}
    ${topCareers.length < 5 ? `<div style="${CARD}"><p style="${PV}">Only ${topCareers.length} scored career paths are stored in this report. No extra path is invented to fill the page; a fresh run with complete answers can add more.</p></div>` : ''}
  `, 3, ';gap:4px!important');

  const cautionReason = (title: string) => {
    const text = title.toLowerCase();
    if (/solo|freelanc/.test(text)) return { why: 'No external deadlines; your momentum drops without structure.', when: 'Viable once a weekly routine and mentor check-ins are in place.' };
    if (/research/.test(text)) return { why: 'Self-directed research can be a valid field, but without structure it delays paid feedback; the timing is the issue for your current income timeline, not the profession itself.', when: 'Viable with a defined brief, weekly review, and a parallel paid skill.' };
    if (/content creation|independent content/.test(text)) return { why: 'Open-ended creative work needs a routine you do not have yet.', when: 'Viable after a fixed publishing schedule is working.' };
    if (/degree|academic/.test(text)) return { why: 'High cost and delayed payoff while you need practical income.', when: 'Viable if chosen for genuine interest with a parallel practical skill.' };
    if (/software|pc|3d|animation|video/.test(text)) return { why: 'Requires device access and practice time you cannot currently confirm.', when: 'Viable after reliable tools and practice time are secured.' };
    if (/startup|speculative/.test(text)) return { why: 'High uncertainty before a stable income base exists.', when: 'Viable after you have a validated offer and some runway.' };
    if (/internship/.test(text)) return { why: 'Unpaid work does not solve your immediate income need.', when: 'Viable only if it clearly builds a paid skill bridge.' };
    return { why: 'Conflicts with your current device/time/energy constraints.', when: 'Only after stable skill income, tools/time, and support are in place.' };
  };
  const cautionCandidates = reconsider.length
    ? reconsider
    : avoidJobs.map((title) => {
        const reason = cautionReason(title);
        return { career_title: title, why_not_now: reason.why, when_viable: reason.when };
      });
  const cautionList: unknown[] = [];
  const seenCautionTokens: Array<Set<string>> = [];
  for (const candidate of cautionCandidates) {
    const title = cleanText(asRecord(candidate).career_title);
    const tokens = new Set(
      title
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token && !['with', 'without', 'and', 'or', 'the', 'a', 'an', 'no', 'on', 'for', 'of', 'to'].includes(token))
    );
    const duplicate = seenCautionTokens.some((previous) => {
      const union = new Set([...tokens, ...previous]);
      const overlap = [...tokens].filter((token) => previous.has(token)).length;
      return union.size > 0 && overlap / union.size >= 0.5;
    });
    if (duplicate || !tokens.size) continue;
    seenCautionTokens.push(tokens);
    cautionList.push(candidate);
    if (cautionList.length >= 4) break;
  }
  const cautionCard = (raw: unknown) => {
    const c = asRecord(raw);
    return `<div style="${CARD}">
      <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:13px;line-height:1.25;font-weight:600;color:#14213D">${esc(cleanText(c.career_title))}</h3>
      <p style="${P}"><strong style="font-weight:600;color:#14213D">Why not now: </strong>${para(firstSentence(c.why_not_now))}</p>
      <p style="${P}"><strong style="font-weight:600;color:#14213D">When viable: </strong>${para(firstSentence(c.when_viable))}</p>
    </div>`;
  };
  const cautionCards = cautionList.map(cautionCard);
  const cautionLeft = cautionCards.filter((_, index) => index % 2 === 0).join('');
  const cautionRight = cautionCards.filter((_, index) => index % 2 === 1).join('');
  const cautionTags = cautionList
    .map((item) => cleanText(asRecord(item).career_title))
    .filter(Boolean)
    .slice(0, cautionList.length)
    .map((item) => `<span style="background:#E8F3F3;color:#0B5E5D;font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px">${esc(item)}</span>`)
    .join('');
  const cautionWhyRaw = avoidWhy || avoidDegrees || m5.mismatchCostNote || 'Based on your stated constraints, slow, rigid, low-autonomy tracks are a poor fit right now. This is a low-confidence caution, not a value judgment.';
  const cautionWhy = firstSentence(dedupeSentences(cautionWhyRaw, 1).join(' ') || cautionWhyRaw);

  const page4 = sheet(`
    <div style="font-size:11px;letter-spacing:2px;font-weight:600;color:#9A3412">PHASE 3 · RED-FLAG WARNING</div>
    <h1 style="${H1}">Raaste Jo Abhi Fit Nahi (${cautionList.length} cautions)</h1>
    <p style="${P}">In raaston se bachen / sirf shart ke sath</p>
    <div style="display:flex;flex-wrap:wrap;gap:6px">${cautionTags || '<span style="background:#E8F3F3;color:#0B5E5D;font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px">Random course hopping</span>'}</div>
    <div style="background:#FFF7ED;border:1px solid #FED7AA;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;gap:5px">
      <div style="font-size:11px;letter-spacing:2px;font-weight:600;color:#9A3412">KYUN ABHI NUKSAN-DEH / LOW-FIT</div>
      <p style="${PV}">${para(cautionWhy)}</p>
    </div>
    <div style="display:flex;gap:12px;align-items:stretch">
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">${cautionLeft}</div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">${cautionRight}</div>
    </div>
    <div style="height:4px"></div>
    <div style="${LABEL}">PHASE 4</div>
    <h1 style="${H1}">Ghalat Field Ka Nuksan, Sahi Field Ka Faida</h1>
    <div style="display:flex;gap:12px;align-items:stretch">
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD}">
          <div style="font-size:11px;letter-spacing:2px;font-weight:600;color:#9A3412">AGAR RAASTA AAP KE KHILAF GAYA</div>
          <p style="${PV}">Waqt aur mehnat lagti hai, lekin skill aur income pakki nahi banti.</p>
          <p style="${PV}">Zehni thakan aur self-doubt barhta hai ("main fail ho gayi").</p>
          <p style="${PV}">Direction baar-baar badalne se confidence kam hota hai.</p>
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD}">
          <div style="${LABEL}">AAP KE LIYE YEH RAASTA KYUN SAHI HAI</div>
          <p style="${PV}">${para(firstSentence(p3.why_your_track_wins || m3.primaryCognitiveReasoning || m8.whyBestFit))}</p>
          <p style="${PV}">Best career match: ${esc(cleanText(asRecord(topCareers[0]).career_title) || primary || dealLabel)} (${esc(topScore)})</p>
        </div>
      </div>
    </div>
    <div style="background:#E8F3F3;border:1px solid #BFE0DF;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;gap:5px">
      <div style="${LABEL}">COUNSELOR NOTE</div>
      <p style="${PV}">${para(firstSentence(p2.zero_negativity_framing_note) || 'Focus on direction, not ability.')}</p>
    </div>
    <div style="background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:7px 12px;display:flex;flex-direction:column;gap:2px">
      <div style="font-size:10px;letter-spacing:1.5px;font-weight:600;color:#0E7C7B">METHODOLOGY APPENDIX: HOW THE ALIGNMENT SCORE IS BUILT</div>
      <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>Formula:</strong> Alignment = round(100 × (I + S + C + A + F) ÷ 88), bounded 0–100 and rounded to the nearest whole number (half up). M is displayed but never ranked.</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 14px">
        <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>I Interest /25:</strong> 65% primary RIASEC + 35% secondary RIASEC (no catalogue influence); Q02/05/06/07/09/11/12/17/18/19. Missing = unknown.</p>
        <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>S Practical Activity Evidence /20:</strong> 2 = general organization only (Q16); 5 = one relevant activity; 10 = relevant project + learning/outcome (Q20 + Q08 + attendance); 15 = independently verified portfolio; 20 = demonstrated professional competency. Relevance = activity domain matches the career family; one project supports one family only. Insufficient evidence = "not established" (not inability).</p>
        <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>C Constraints /18:</strong> 18 start; phone-only -2; phone-only + PC-heavy career -7; unknown daily time -2; no internet -3; floor 6. Only deductions, so the maximum is 18.</p>
        <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>A Access /15:</strong> phone-only + PC-heavy career 6; phone-only + compatible career 11; shared laptop 12; confirmed laptop/PC 14; unknown 9 (Q24/resources). Unknown is not unavailable.</p>
        <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>F Adaptability /10:</strong> fixed career-category prior (AI 9; video/WP/game/3D 7; else 8); internal, not current device compatibility.</p>
        <p style="margin:0;font-size:8px;line-height:1.2;color:#14213D"><strong>M Catalogue alignment /10:</strong> curated catalogue prior only; excluded from the ranked total and not live or dated market data.</p>
        <p style="margin:0;font-size:8px;line-height:1.2;color:#475569;grid-column:1/-1"><strong>Total maximum 88 =</strong> Interest 25 + Practical Activity Evidence 20 + Constraints 18 + Access 15 + Adaptability 10. Direction indicator, not a success probability; not calibrated.</p>
      </div>
    </div>
  `, 4, ';gap:2px!important');

  const stageText = 'Stage: early-career learner (based on your answers).';
  const evidenceTypeLine = [
    activityEvidence.learning ? 'self-reported learning/exploration (Q08)' : '',
    activityEvidence.planning ? 'general organization/responsibility (Q16)' : '',
    activityEvidence.creativeProject ? 'self-reported creative/social media project (Q20)' : '',
    'verified portfolio: none (not independently reviewed)',
    'professional competency: not established',
  ].filter(Boolean).join(' · ');
  const requiredText = gapRequired.join('; ') || cleanText(ik.missing_ikigai_piece) || primary || 'One practical, market-facing skill';
  const roadmapWeeks = asArray(plan.roadmap_weeks).map((raw) => asRecord(raw));
  const weekCard = (index: number, fallbackTasks: string, fallbackDone: string) => {
    const week = roadmapWeeks[index] || {};
    const window = cleanText(week.window) || '';
    const tasks = cleanText(week.tasks) || fallbackTasks;
    const done = cleanText(week.done_when) || fallbackDone;
    return `<p style="${PV};font-size:8.5px"><strong>${esc(window)}:</strong> ${esc(tasks)}</p>
      <p style="margin:0;color:#475569;font-size:8.5px"><strong>Done when:</strong> ${esc(done)}</p>`;
  };


  const page5 = sheet(`
    <div style="${LABEL}">PHASE 5</div>
    <h1 style="${H1}">Aap ki Haqeeqat aur Shuruat ka Point</h1>
    <div style="${CARD};padding:8px 12px">
      <div style="${LABEL}">BACKGROUND &amp; AVAILABLE RESOURCES (SELF-REPORTED)</div>
      <p style="${PV};font-size:9px;line-height:1.3">${esc(stageText)} ${esc(deviceNote)} · ${esc(internetNote.replace('not captured (unknown, not treated as unavailable)', 'unknown (not treated as unavailable)'))} · Daily time: ${esc(hours)} (self-reported).</p>
      <p style="margin:0;color:#475569;font-size:8.5px;line-height:1.3">Resource information: ${esc(resourceCompleteness)}. Assessment answers: ${hasAudit ? `${answeredCount}/27 recorded` : 'not captured in this stored report'}.</p>
    </div>
    <div style="background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:10px 14px;display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin:0">
      <div style="${LABEL};grid-column:1/-1">SKILL GAP (ONE SERVICE, START HERE)</div>
          <p style="margin:0;color:#14213D;font-size:9px;grid-column:1/-1"><strong>Initial service:</strong> ${esc(gapService || 'one service to confirm with your counselor')}${gapServiceBasis ? ` (${esc(gapServiceBasis)})` : ''}</p>
          ${gapBackground.length ? `<p style="margin:0;color:#475569;font-size:8.5px;grid-column:1/-1">Background only (not skill evidence): ${esc(gapBackgroundSafe.join('; '))}</p>` : ''}
          <p style="margin:0;color:#14213D;font-size:9px"><strong>Required:</strong> ${esc(gapRequired.join('; ') || requiredText)}</p>
          <p style="margin:0;color:#14213D;font-size:9px"><strong>Evidence types:</strong> ${esc(evidenceTypeLine)}</p>
          <p style="margin:0;color:#14213D;font-size:9px"><strong>Self-reported:</strong> ${esc(gapSelfReported || 'none captured')}</p>
          <p style="margin:0;color:#14213D;font-size:9px"><strong>Unverified:</strong> ${esc(gapUnverified.length ? gapUnverified.join('; ') : 'none (every required skill has some evidence)')}</p>
          ${repairedClassification.length ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:1px 14px;grid-column:1/-1">${repairedClassification.map((c) => { const cr = asRecord(c); return `<div style="font-size:8px;line-height:1.25;color:#475569"><strong>${esc(cleanText(cr.skill))}</strong> — ${esc(cleanText(cr.status) || 'unverified')}${cleanText(cr.evidence_id) ? ` · ${esc(cleanText(cr.evidence_id))}` : ''}${cleanText(cr.evidence_excerpt) ? ` · "${esc(firstSentence(cleanText(cr.evidence_excerpt)))}"` : ''}</div>`; }).join('')}</div>` : ''}
          <p style="margin:0;color:#14213D;font-size:9px"><strong>Priority gaps:</strong> ${esc(gapPriority.length ? gapPriority.join('; ') : 'none — no required skill is unverified')}</p>
          <p style="margin:0;color:#14213D;font-size:9px;grid-column:1/-1"><strong>Practice:</strong> ${esc(gapAssignments.slice(0, 2).join('; ') || 'one guided task')} · <strong>Portfolio:</strong> ${esc(gapPortfolio.join('; ') || '3 samples; 1 before/after case study; 1 client-ready file')}</p>
    </div>
    <div style="${LABEL}">PHASE 6</div>
    <h1 style="${H1}">Aap Ke Liye Practical Hal aur 6-Mah Ka Roadmap</h1>
    <div style="${CARD}">
      <div style="${LABEL}">PROVISIONAL LEARNING OPTION · VERIFICATION REQUIRED</div>
      <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:15px;line-height:1.2;font-weight:600;color:#14213D">${esc(dealLabel || primary || 'Recommended Smart Learning path')}</h3>
      <p style="margin:0;background:#FEF3C7;color:#92400E;font-size:9px;font-weight:600;line-height:1.25;padding:4px 8px;border-radius:8px">${esc(courseProvisional)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:4px">${tags.map((tag) => `<span style="background:#E8F3F3;color:#0B5E5D;font-size:8.5px;font-weight:600;padding:2px 8px;border-radius:999px">${esc(tag)}</span>`).join('')}</div>
      <p style="margin:0;color:#14213D;font-size:8.5px;line-height:1.25"><strong>Modules (provisional): </strong>${esc(courseMapText || 'not stored')}. Syllabus not yet verified.</p>
      <p style="margin:0;color:#14213D;font-size:8.5px;line-height:1.25"><strong>Verify first: </strong>${esc(verification.join(' · ') || 'syllabus, total cost, schedule, and phone compatibility')}. <strong>Alternatives: </strong>${esc(alternatives.join(' · ') || 'free practice briefs, one paid trial task, or one short module')}.</p>
      <p style="margin:0;color:#475569;font-size:8px;line-height:1.25">${esc(affiliation || 'The training provider is associated with this report; course details are not independently verified.')}</p>
    </div>
    <div style="display:flex;gap:12px;align-items:stretch">
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD};padding:6px 12px">
          <div style="${LABEL}">MAH 1-2</div>
          <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:13px;line-height:1.25;font-weight:600;color:#14213D">PRACTICAL TRAINING</h3>
          ${weekCard(0, 'Learn one service and complete initial practice; set a weekly routine and two fixed practice blocks.', 'One saved output plus a written note on what was hard.')}
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD};padding:6px 12px">
          <div style="${LABEL}">MAH 3</div>
          <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:13px;line-height:1.25;font-weight:600;color:#14213D">PORTFOLIO &amp; DELIVERY TEST</h3>
          ${weekCard(1, 'Three samples, one mock client conversation, and one written feedback request.', 'Three samples saved and feedback recorded.')}
        </div>
      </div>
      <div style="flex:1;display:flex;flex-direction:column;gap:12px">
        <div style="${CARD};padding:6px 12px">
          <div style="${LABEL}">MAH 4-6</div>
          <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:13px;line-height:1.25;font-weight:600;color:#14213D">QUALITY, OUTREACH &amp; REVIEW</h3>
          ${weekCard(2, 'Start ten meaningful conversations (replies are not guaranteed), revise samples from feedback, and log each initiated conversation.', 'Ten meaningful conversations started and one revised sample.')}
          <div style="height:1px;background:#D9DEE7;margin:2px 0"></div>
          <p style="${PV};font-size:8.5px"><strong>${esc(cleanText((roadmapWeeks[3] || {}).window) || 'Month 6')}:</strong> ${esc(cleanText((roadmapWeeks[3] || {}).tasks) || 'Review results, improve the offer, and decide the next development path; income remains optional.')} <span style="color:#475569"><strong>Done when:</strong> ${esc(cleanText((roadmapWeeks[3] || {}).done_when) || 'A written review, one updated offer, and a next-step decision.')}</span></p>
        </div>
      </div>
    </div>
    <div style="background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:6px 12px;display:flex;flex-direction:column;gap:2px">
      <div style="${LABEL}">BEGINNER ANALYTICS (PHONE-FRIENDLY)</div>
      <p style="margin:0;color:#14213D;font-size:8.5px;line-height:1.25">1) Open Insights and record reach and impressions for your last three posts. 2) Engagement % = (likes + comments + saves + shares) ÷ reach × 100. 3) Put the three posts in a small table. 4) Mark the strongest format. 5) Write one improvement and test it on the next post.</p>
      <p style="margin:0;color:#475569;font-size:8px;line-height:1.2">Analytics stays unverified until real metrics and your written analysis are saved.</p>
    </div>
    <div style="background:#fff;border:1px solid #D9DEE7;border-radius:10px;padding:6px 14px;margin:0">
      <div style="${LABEL}">90-DAY MILESTONES (NO INCOME GUARANTEE)</div>
      <p style="margin:0;color:#14213D;font-size:8.5px;line-height:1.25"><strong>Portfolio:</strong> 3 completed samples · <strong>Outreach:</strong> 10 meaningful conversations initiated · <strong>Client validation:</strong> 1 genuine conversation with written feedback · <strong>Paid opportunity:</strong> optional, not guaranteed. No income is guaranteed; market demand is not verified here.</p>
    </div>
    <div style="background:#14213D;border:1px solid #14213D;border-radius:10px;padding:8px 14px;display:flex;flex-direction:column;gap:2px">
      <div style="font-size:10px;letter-spacing:2px;font-weight:600;color:#7DD3D1">AAP KA AGLA BEHTAR QADAM</div>
      <h3 style="margin:0;font-family:'Space Grotesk',sans-serif;font-size:14px;font-weight:600;color:#fff">1-on-1 Career Counseling Session</h3>
      <p style="margin:0;color:#fff;font-weight:600;font-size:9px">Counseling Session Book Karein (Zoom/WhatsApp) · ${esc(ctaPlace)} · WhatsApp 0317-5897243 (reply "CAREER SESSION")</p>
    </div>
  `, 5, ';gap:2px!important');

  const pages = [cover, page2, page3, page4, page5];
  const printCss = printPageCss('career', session, name, true);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(name)} Career Counseling Report</title><style>${DOSSIER_CSS}</style><style>${DOSSIER_REDESIGN_CSS}</style>${printCss}</head><body><div class="sv-dossier-root">${pages.join('')}</div></body></html>`;
}

function buildCareerDossierHtmlLegacy(
  fullReport: FullCareerDiagnosticReport,
  modules: CareerEightModuleLangContent,
  meta: DossierMeta
): string {
  const fr = asRecord(fullReport);
  const report = asRecord(modules);
  const m1 = asRecord(report.module1);
  const m2 = asRecord(report.module2);
  const m3 = asRecord(report.module3);
  const m4 = asRecord(report.module4);
  const m5 = asRecord(report.module5);
  const m6 = asRecord(report.module6);
  const m7 = asRecord(report.module7);
  const m8 = asRecord(report.module8);
  const p1 = asRecord(fr.page_1_personality_and_nlp);
  const p2 = asRecord(fr.page_2_positive_strengths_and_cognitive_dna);
  const p3 = asRecord(fr.page_3_career_fit_vs_mismatch);
  const p4 = asRecord(fr.page_4_six_month_roadmap_and_earning);
  const rev = asRecord(fr.master_revelation_five_parts);

  const name = String((meta as any)?.userName || (report as any)?.user?.fullName || 'Student');
  const city = meta.city || '';
  const first = name.split(' ')[0] || name;
  const gender = inferGender(name, (meta as any).gender);
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = meta.sessionId || generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  const edition = meta.edition || 'ENGLISH EDITION';
  const isRoman = /roman|urdu/i.test(edition) || String(fr.language || '').toLowerCase().includes('roman');

  const clarity = intValue(m1.clarityScore);
  const gap = intValue(m2.gapPercent);
  const selfScore = intValue(m2.selfImageScore);
  const observed = intValue(m2.observedBehavioralScore);
  const primaryMatch = intValue(m3.primaryMatchPercent);
  const backupMatch = intValue(m3.backupMatchPercent);
  const risk = m5.riskLevel || 'Trap Risk';
  const trapTitle = cleanText(m5.trapTitle || 'The Explorer Trap');
  const deviceRaw = cleanText(m1.deviceCalibrationNote || m6.deviceCalibration || (meta as any).device || 'Resource access not confirmed (missing/unclear answer)');
  const deviceGuess = deviceRaw.toLowerCase();
  const mobile = /smartphone only|mobile-only|sirf smartphone|sirf mobile|phone-only/i.test(deviceRaw);
  const deviceNote = /not confirmed|missing|ghair wazeh|tasdeeq nahi/i.test(deviceRaw)
    ? 'Device/resources: not fully confirmed'
    : (mobile ? 'Mobile-first (reported)' : (/laptop|pc|computer/i.test(deviceRaw) ? 'Laptop/PC access reported' : 'Device/resources: see evidence'));
  const primary = cleanText(m3.primaryTrackTitle || '');
  const backup = cleanText(m3.backupTrackTitle || '');
  const rec = asRecord(p4.smart_learning_recommendation || p4.primary_recommendation);
  const dealLabel = cleanText(rec.primary_deal || primary);
  const tags = asArray(rec.specific_courses_to_focus || rec.required_courses).slice(0, 6);
  const deals = asArray(m8.deals);
  const primaryDeal = asRecord(deals[0]) || {};
  const compDeal = asRecord(deals[1]) || {};
  const svNotice = cleanText(primaryDeal.svVipNotice) || cleanText(compDeal.svVipNotice);
  const svNoticeClean = svNotice.replace(/SV-?VIP/gi, 'counseling').replace(/\s{2,}/g, ' ').trim();
  const hours = cleanText(m6.dailyHoursLabel || (meta as any).dailyHours || (isRoman ? 'rozana 2-4 focused ghantay' : '2-4 focused hours daily'));
  const heroHours = clip(hours, 70);

  const isWah = /(wah cantt|wah|taxila|hassan abdal|hasan abdal)/i.test(city);
  const isStudent = !/(founder|business owner|owner|agency|ceo)/i.test(String((meta as any).userType || (meta as any).persona || 'student'));
  const ctaPlace = isWah ? 'Smart Learning Institute · Wah Cantt, Barrier No. 3, Ahmad Nagar Stop' : (isRoman ? 'Online Zoom / WhatsApp 1-on-1 Strategy Session (aap ke shehar ke liye)' : 'Online Zoom / WhatsApp 1-on-1 Strategy Session (for your city)');
  const ctaAction = isStudent ? (isRoman ? 'Apni Free 1-on-1 Career Counseling / Strategy Session book karein' : 'Book your free 1-on-1 Career Counseling / Strategy Session') : (isRoman ? 'Apni 1-on-1 Business Strategy Session book karein' : 'Book your 1-on-1 Business Strategy Session');

  const topCareers = asArray(p3.top_3_careers).slice(0,5);
  const reconsider = asArray(p3.careers_to_reconsider).slice(0,5);
  const wnt = asRecord(p3.what_not_to_do);
  const avoidJobs = asArray(wnt.avoid_jobs_and_fields).map(cleanText).filter(Boolean).slice(0,6);
  const avoidDegrees = cleanText(wnt.avoid_degrees_and_colleges);
  const avoidWhy = cleanText(wnt.why_they_drain_you);
  const strengthCards = asArray(p2.what_you_are_made_for).slice(0,4);
  const blind = asArray(m1.blindSpots).map(cleanText).filter(Boolean).slice(0,2);
  const strengths = asArray(m1.coreStrengths).map(cleanText).filter(Boolean).slice(0,3);
  const metaPrograms = asRecord(p1.meta_programs_breakdown);
  const vak = asRecord(p1.vak_sensory_profile);
  const dna = asRecord(p2.cognitive_dna);
  const mb = asRecord(p4.mental_block_breaker);
  const plan = asRecord(p4.six_month_action_plan);
  const ik = asRecord(p4.ikigai_and_learning_strategy);
  const gapProfile = asRecord(ik.skill_gap);
  const gapRequired = asArray(gapProfile.required_skills).map(cleanText).filter(Boolean).slice(0, 3);
  const gapDemonstrated = asArray(gapProfile.demonstrated_skills).map(cleanText).filter(Boolean).slice(0, 2);
  const gapItems = asArray(gapProfile.skill_gaps).map(cleanText).filter(Boolean).slice(0, 3);
  const gapActions = asArray(gapProfile.priority_actions).map(cleanText).filter(Boolean).slice(0, 2);
  const gapEvidence = asArray(gapProfile.evidence_ids).map(cleanText).filter(Boolean).join(', ');
  const coreVerdict = clip((dedupeSentences(p1.archetype_three_line_summary,2).join(' ') || cleanText(p1.archetype_three_line_summary)), 260);

  const sensory = cleanText(vak.dominant_channel || 'Visual / Auditory / Kinesthetic');
  const thinking = cleanText(dna.thinking_style || (primary ? `${primary} mindset` : 'Practical thinker'));
  const badge = `${sensory.split(' ')[0]} + ${thinking.split(' ').slice(0,3).join(' ')}`.slice(0,60);
  const confidence = Math.round((selfScore + clarity) / 2);
  const resilience = clip(dna.emotional_resilience_and_grit || 'Resilience observed from your answers.', 180);

  const evidenceRows = asArray(m2.evidenceRows).slice(0,5).map((raw) => {
    const row = asRecord(raw);
    const alignment = cleanText(row.alignment || 'Watch');
    const cls = /divergent|watch/i.test(alignment) ? 'status-watch' : 'status-aligned';
    return `<tr>
      <td>${para(clip(row.claim, 170))}</td>
      <td>${para(clip(row.observedTrait, 170))}</td>
      <td><span class="status ${cls}">${esc(alignment || 'Aligned')}</span></td>
    </tr>`;
  }).join('');

  const topCareerCards = topCareers.map((raw) => {
    const career = asRecord(raw);
    const b = asRecord(career.score_breakdown);
    const evidence = asArray(career.evidence_ids).map((x) => cleanText(x)).filter(Boolean).join(', ') || 'Q07, Q12, Q23';
    const breakdown = `Interest ${intValue(b.interest)}/25 · Strengths ${intValue(b.strengths)}/20 · Constraints ${intValue(b.constraints)}/20 · Access ${intValue(b.skill_access)}/15 · Market ${intValue(b.market)}/10 · Future ${intValue(b.future)}/10`;
    return `<div class="path-card"><div class="head"><div class="num-title"><div class="num">${esc(career.rank)}</div><div><h3>${esc(cleanText(career.career_title))}</h3><div class="meta">Match ${esc(cleanText(career.match_percentage))}</div></div></div><span class="pill pill-orange">#${esc(career.rank)} Fit</span></div><div class="block"><div class="lbl">Why it fits</div><div class="val">${para(clip(career.why_it_fits_your_soul, 240))}</div></div><div class="grid2" style="margin-top:5px"><div class="block"><div class="lbl">Earning path (targets, not guarantees)</div><div class="val">${para(clip(career.earning_timeline, 170))}</div></div><div class="block"><div class="lbl">Pakistan market</div><div class="val">${para(clip(career.pakistani_market_scope, 170))}</div></div></div><div class="tiny muted" style="margin-top:4px"><strong>Score:</strong> ${esc(breakdown)} · <strong>Evidence:</strong> ${esc(evidence)} · <strong>Confidence:</strong> ${esc(cleanText(career.confidence) || 'medium')}</div><div class="tiny muted">${esc(cleanText(career.market_note) || 'Market snapshot not live-verified.')}</div></div>`;
  }).join('');

  const avoidTags = avoidJobs.map((item) => `<span class="tag">${esc(item)}</span>`).join('');
  const cautionCards = reconsider.map((raw) => {
    const c = asRecord(raw);
    return `<div class="avoid-card" style="margin-bottom:6px"><h3 style="font-size:9pt;margin:0 0 4px">${esc(cleanText(c.career_title))}</h3><div class="txt"><strong>Why not now:</strong> ${para(clip(c.why_not_now, 220))}</div><div class="txt" style="margin-top:4px"><strong>When viable:</strong> ${para(clip(c.when_viable, 180))}</div></div>`;
  }).join('');

  const heroStats = `
    <div class="hero-stats">
      <div class="stat"><div class="label">Clarity Score</div><div class="value">${clarity}<span class="denom">/100</span></div><div class="note">${esc(isRoman ? 'Jawabon ki wazahat' : 'Answer clarity')}</div></div>
      <div class="stat"><div class="label">Primary Match</div><div class="value">${primaryMatch}<span class="denom">%</span></div><div class="note">${esc(clip(primary, 48) || 'Best-fit track')}</div></div>
      <div class="stat"><div class="label">Self-Image Gap</div><div class="value">${gap}<span class="denom">%</span></div><div class="note">Self ${selfScore} vs Observed ${observed}</div></div>
      <div class="stat"><div class="label">Daily Capacity / Resources</div><div class="value" style="font-size:10.5pt;line-height:1.25;margin-top:8px">${esc(heroHours)}</div><div class="note">${esc(deviceNote)}</div></div>
    </div>`;

  const cover = `
    <div class="hero">
      <div class="meta">Licensed Personal Blueprint · ${esc(name)} · Session ${esc(session)} · Unauthorized Resale Prohibited</div>
      <div class="kicker">Smart Vision AI · Master Diagnostic System 2026</div>
      <h1>Career Counseling<br>Report</h1>
      <div class="name">${esc(name)} · ${esc(city)}</div>
      <div class="sub">${esc(isRoman ? 'Aap ke 27 jawabon par mabni, asaan aur practical career counseling report.' : 'A simple, practical career counseling report built from your 27 answers.')}</div>
      <div class="tiny muted" style="margin:-4px 0 10px">Session: ${esc(session)} · Generated: ${esc(generated)}</div>
      <div style="margin-bottom:10px"><span class="pill pill-orange">${esc(edition)}</span></div>
      ${heroStats}
    </div>
    <div class="soft-cream card" style="margin-top:10px">
      <div class="kicker-line">One-Line Core Verdict</div>
      <p class="small" style="margin:4px 0 0"><strong>${esc(first)}</strong> — ${para(coreVerdict)}</p>
    </div>`;

  const phase1 = `
    ${goldHeader({ ...meta, sessionId: session, edition })}
    <div class="card">
      <div class="eyebrow">PHASE 1 · INSTANT PERSONALITY IDENTITY</div>
      <div class="module-title">Instant Personality Identity &amp; Thinking Badge</div>
      <div class="grid3">
        <div class="soft-cream"><div class="kicker-line">Self-Reported Learning Preference (VAK)</div><div class="small" style="margin-top:4px"><strong>${esc(sensory)}</strong></div><div class="tiny muted" style="margin-top:3px">${para(clip(vak.learning_and_work_implication, 140))}</div><div class="tiny muted" style="margin-top:3px">Self-report only — not a diagnosis or measured ability.</div></div>
        <div class="soft-cream"><div class="kicker-line">Answer Clarity (not a psychological score)</div><div class="small" style="margin-top:4px"><strong>${confidence}/100</strong> clarity signal</div><div class="tiny muted" style="margin-top:3px">${para(resilience)}</div><div class="tiny muted" style="margin-top:3px">Derived from answer consistency, not clinical testing.</div></div>
        <div class="soft-cream"><div class="kicker-line">Observed Thinking Pattern</div><div class="small" style="margin-top:4px"><span class="pill pill-orange">${esc(badge)}</span></div><div class="tiny muted" style="margin-top:3px">${para(clip(thinking, 120))}</div><div class="tiny muted" style="margin-top:3px">A hypothesis from self-report, not a fixed label.</div></div>
      </div>
    </div>`;

  const phase2 = `
    <div class="card">
      <div class="eyebrow">PHASE 2 · EVIDENCE FROM YOUR 27 ANSWERS</div>
      <div class="module-title">Aap ke Jawabon ka Thos Saboot</div>
      <div class="grid2">
        <div class="soft-green"><div class="kicker-line">Core Strengths (evidence)</div>${ul(strengths.length?strengths:['Practical effort aur seekhne ka jazba.'])}</div>
        <div class="soft-pink"><div class="kicker-line">Blind Spots (watch)</div>${ul(blind.length?blind:['Focus aur consistency ko system chahiye.'])}</div>
      </div>
      <table class="tbl" style="margin-top:8px"><thead><tr><th style="width:34%">Aap ka Khayal (Self-Image)</th><th>Jawabon ka Saboot (Observed Reality)</th><th style="width:14%">Status</th></tr></thead><tbody>${evidenceRows || '<tr><td colspan="3">Evidence rows unavailable.</td></tr>'}</tbody></table>
      <p class="tiny muted" style="margin-top:6px">Self ${selfScore} · Observed ${observed} · Gap ${gap}% — gap growth ka mauqa hai.</p>
    </div>`;

  const phase3 = `
    ${goldHeader({ ...meta, sessionId: session, edition })}
    <div class="card">
      <div class="eyebrow">PHASE 3 · BEST-FIT CAREERS VS RED-FLAG WARNING</div>
      <div class="module-title">Sahi Raasta vs Ghalat Raasta</div>
      <div class="grid2" style="align-items:start">
        <div>
          <div class="soft-green" style="margin-bottom:6px"><strong>Best-Fit Career Paths</strong></div>
          ${topCareerCards || '<p class="small">Top career paths unavailable.</p>'}
        </div>
        <div>
          <div class="avoid-card"><h3>⚠ Raaste Jo Abhi Fit Nahi (5 cautions)</h3>
            <div class="lbl">In raaston se bachen / sirf shart ke sath</div><div class="tagcloud" style="margin-bottom:8px">${avoidTags || '<span class="tag">Random course hopping</span>'}</div>
            <div class="lbl">Kyun abhi nuksan-deh / low-fit</div><div class="txt">${para(clip(avoidWhy || avoidDegrees || 'Yeh raastay aap ki qudrati strengths se match nahi karte, is liye mehnat ke bawajood result nahi banta.', 260))}</div>
          </div>
          ${cautionCards || ''}
        </div>
      </div>
    </div>`;

  const phase4 = `
    <div class="card">
      <div class="eyebrow">PHASE 4 · PSYCHOLOGY OF MISMATCH</div>
      <div class="module-title">Ghalat Field Ka Nuksan, Sahi Field Ka Faida</div>
      <div class="grid2">
        <div class="soft-pink"><div class="kicker-line">Agar raasta aap ke khilaf gaya</div>
          <p class="small" style="margin:0 0 6px">${para(clip(m5.mismatchCostNote || wnt.why_they_drain_you || ('Aap ne khud bataya ke ghalat direction ka khauf hai — isi liye ghalat field mehngi parhti hai.'), 280))}</p>
          ${ul([`Waqt aur mehnat lagti hai, lekin skill aur income pakki nahi banti.`,`Zehni thakan aur self-doubt barhta hai ("main fail ho ${g(gender,'gayi','gaya','gaya/gayi')}").`,`Direction baar-baar badalne se confidence kam hota hai.`])}
        </div>
        <div class="soft-green"><div class="kicker-line">Aap ke liye yeh raasta kyun sahi hai</div>
          <p class="small" style="margin:0">${para(clip(p3.why_your_track_wins || m3.primaryCognitiveReasoning || m8.whyBestFit, 260))}</p>
          <div class="next" style="margin-top:8px"><strong>Best match:</strong> ${esc(primary || dealLabel)} (${primaryMatch}%) — ${para(clip(m3.primaryCognitiveReasoning || rec.why_this_matches_you, 170))}</div>
        </div>
      </div>
      <div class="soft-amber" style="margin-top:8px"><strong>Counselor note:</strong> ${para(clip(p2.zero_negativity_framing_note || 'Masla aap ki salahiyat nahi, sirf direction ka tha — sahi direction ke saath yahi strengths kaam karti hain.', 200))}</div>
    </div>`;

  const phase5 = `
    ${goldHeader({ ...meta, sessionId: session, edition })}
    <div class="card">
      <div class="eyebrow">PHASE 5 · STARTING POINT &amp; RESOURCE REALITY AUDIT</div>
      <div class="module-title">Aap ki Haqeeqat aur Shuruat ka Point</div>
      <div class="grid3">
        <div class="soft-cream"><div class="kicker-line">Background &amp; Mindset</div><div class="tiny" style="margin-top:4px">${para(clip((m7.summaryBullets && m7.summaryBullets[0]) || p1.archetype_three_line_summary, 230))}</div></div>
        <div class="soft-cream"><div class="kicker-line">Available Resources</div><div class="tiny" style="margin-top:4px"><strong>Device/resources:</strong> ${esc(deviceRaw || 'Not confirmed (missing/unclear answer)')}</div><div class="tiny" style="margin-top:3px"><strong>Daily time:</strong> ${esc(hours)}</div></div>
        <div class="soft-cream"><div class="kicker-line">Exact Skill Gap (start here)</div><div class="tiny" style="margin-top:4px"><strong>Required:</strong> ${para(gapRequired.join('; ') || cleanText(ik.missing_ikigai_piece) || primary)}</div><div class="tiny" style="margin-top:3px"><strong>Demonstrated:</strong> ${para(gapDemonstrated.join('; ') || 'No practical proof captured yet')}</div><div class="tiny" style="margin-top:3px"><strong>Gaps:</strong> ${para(gapItems.join('; ') || 'Add one portfolio-style proof before claiming this skill')}</div><div class="tiny muted" style="margin-top:3px">${esc(gapActions[0] || 'Start with one guided practice task and save the output.')}${gapEvidence ? ` · Evidence: ${esc(gapEvidence)}` : ''}</div></div>
      </div>
      <div class="soft-blue" style="margin-top:8px"><strong>Reality check:</strong> ${para(clip(p4.ai_and_skill_reality_note || 'Aap ke maujooda resources kaam shuru karne ke liye kaafi hain — zaroorat sirf sahi skill aur direction ki hai.', 300))}</div>
    </div>`;

  const phase6 = `
    <div class="card">
      <div class="eyebrow">PHASE 6 · SMART LEARNING TRAINING MODEL &amp; 6-MONTH EARNING ROADMAP</div>
      <div class="module-title">Aap Ke Liye Practical Hal aur 6-Mah Ka Roadmap</div>
      <div class="deal-card">
        <div class="row"><span class="pill pill-orange">${esc(cleanText(rec.recommendation_type) || 'Recommended Path')}</span><span class="pill pill-navy">Smart Learning</span></div>
        <h3>${esc(dealLabel || primary)}</h3>
        <div class="tagcloud">${tags.map((tag)=>`<span class="tag">${esc(cleanText(tag))}</span>`).join('')}</div>
        <p class="small" style="margin-top:6px"><strong>Yeh aap ke liye kyun fit hai:</strong> ${para(clip(rec.why_this_matches_you || m8.whyBestFit, 300))}</p>
        <div class="soft-green" style="margin-top:6px"><strong>Aap ke maslay ka practical hal:</strong> ${esc(isRoman
          ? 'Aap ki baat se saaf hai ke aap ko direction aur confidence chahiye — sirf aur courses jama karna hal nahi. Is ke liye Smart Learning ka structured training model madad deta hai: clear plan, guided skill practice, aur experienced mentor ki feedback, taake aap ghalat direction se bach kar apne pehle real result tak pohanch saken.'
          : 'Your answers show you need direction and confidence — collecting random courses is not the solution. Smart Learning’s structured training model addresses this gap with a clear plan, guided skill practice, and mentor feedback so you can avoid wrong turns and reach your first real result.')}</div>
        <div class="next" style="margin-top:6px"><strong>Agla qadam:</strong> ${para(clip(rec.recommended_next_step || m8.solutionDirective, 240))}</div>
      </div>
      <div class="grid3" style="margin-top:8px">
        <div class="phase"><div class="h">Mah 1-2</div><span class="pill pill-orange">Practical Training</span><div class="tiny" style="margin-top:4px">${para(clip(plan.months_1_to_2_learning, 250))}</div></div>
        <div class="phase"><div class="h">Mah 3</div><span class="pill pill-orange">Live Practice &amp; Portfolio</span><div class="tiny" style="margin-top:4px">${para(clip(plan.month_3_internship, 230))}</div></div>
        <div class="phase"><div class="h">Mah 4-6</div><span class="pill pill-orange">Client / Earning Start</span><div class="tiny" style="margin-top:4px">${para(clip(plan.months_4_to_6_launch, 250))}</div></div>
      </div>
      <div class="soft-yellow" style="margin-top:8px"><strong>90-day milestone:</strong> ${para(clip(cleanText(p4.earning_milestone_timeline).replace(/\$100\/Month\s*\(\$100 mahana\)\s*/gi,'pehli stable earning milestone ').replace(/Smart Learning ki live internship/gi,'guided practical internship'), 210))}</div>
      <div class="cta" style="margin-top:10px">
        <div class="kicker">Aap ka Agla Behtar Qadam</div>
        <h2>${esc(isRoman ? '1-on-1 Career Counseling Session' : '1-on-1 Career Counseling Session')}</h2>
        <p class="small" style="margin:0 0 8px;color:#E2E8F0">${esc(isRoman ? 'Is report ko samajh kar agla qadam lena asaan ho jata hai. Aik counselor ke saath baith kar apni situation ke mutabiq clear roadmap tay karein.' : 'The next step is easier with guidance. Sit with a counselor to turn this report into a clear roadmap for your situation.')}</p>
        <div class="btn">${esc(isWah ? 'Counseling Session Book Karein (Campus)' : 'Counseling Session Book Karein (Zoom/WhatsApp)')}</div>
        <p class="tiny" style="margin-top:10px;color:#CBD5E1">${esc(ctaPlace)} · WhatsApp 0317-5897243</p>
      </div>
    </div>`;

  const pages = [
    cover + phase1,
    phase2,
    phase3,
    phase4,
    phase5,
    phase6,
  ];

  return documentShell(`${name} Career Diagnostic Dossier`, pages, meta, 'career');
}

export function buildIdeaDossierHtml(
  modules: IdeaEightModuleLangContent,
  meta: DossierMeta
): string {
  const report = asRecord(modules);
  const m1 = asRecord(report.module1);
  const m2 = asRecord(report.module2);
  const m3 = asRecord(report.module3);
  const m4 = asRecord(report.module4);
  const m5 = asRecord(report.module5);
  const m6 = asRecord(report.module6);
  const m7 = asRecord(report.module7);
  const m8 = asRecord(report.module8);

  const name = String((meta as any)?.userName || (report as any)?.user?.fullName || 'Founder');
  const city = meta.city || '';
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  const edition = meta.edition || 'ENGLISH EDITION';
  const isRoman = /roman|urdu/i.test(edition);

  const score = intValue(m1.scorePercent);
  const status = m1.statusBadge || 'TESTABLE';
  const gap = intValue(m2.gapPercent);
  const confidence = intValue(m2.selfReportedConfidence);
  const consistency = intValue(m2.observedConsistency);
  const capital = intValue(m5.startingCapitalPkr);
  const burn = intValue(m5.estimatedMonthlyBurnPkr);
  const runway = m5.currentExpiryLabel || '';
  const pivoted = m5.pivotedRunwayLabel || '';
  const halfLife = m5.capitalHalfLifeDays || '';
  const pivotedHalf = m5.pivotedHalfLifeDays || '';
  const testBudget = m6.maxTestBudgetPkr || '';
  const headline = m1.verdictHeadline || '';
  const dimensions =
    meta.dimensions ||
    fallbackIdeaDimensions(m1, m2, m4, m5);

  const heroStats = `
    <div class="stats">
      <div class="stat"><div class="label">Validation Score</div><div class="value">${score}/100</div><div class="sub">${esc(status)}</div></div>
      <div class="stat"><div class="label">Self-Report Gap</div><div class="value">${gap}%</div><div class="sub">Confidence ${confidence} vs observed ${consistency}</div></div>
      <div class="stat"><div class="label">Current Runway</div><div class="value" style="font-size:10pt">${esc(runway)}</div><div class="sub">At ${num(burn)}/month burn</div></div>
      <div class="stat"><div class="label">First Test Budget</div><div class="value" style="font-size:10pt">${esc(testBudget)}</div><div class="sub">Hard cap before proof</div></div>
    </div>
  `;

  const snapshot = `
    <div class="card tight">
      <div class="snapshot-head">
        <div>
          <div class="eyebrow">Executive Snapshot</div>
          <div class="module-title small" style="margin-bottom:2px">What the Evidence Supports — and What It Does Not</div>
          <div class="tiny muted">Five evidence dimensions. The weakest score is the constraint that decides the next 45 days.</div>
        </div>
        <div style="text-align:right"><span class="pill pill-orange">${esc(status)}</span><br><div class="tiny muted">Starting capital ${num(capital)}</div></div>
      </div>
      <div class="grid2" style="margin-top:7px;align-items:start">
        <div>${bars(dimensions)}</div>
        <div class="note">
          <strong>Verdict.</strong> ${para(clip(headline, 220))}<br><br>
          <strong>Constraint.</strong> Capital &amp; runway is the weakest dimension. Validate with the smallest paid proof before touching the rest of the capital.
        </div>
      </div>
    </div>
  `;

  const verdictLines = asArray(m1.verdictLines)
    .slice(0, 3)
    .map((line) => `<li>${para(clip(line, 210))}</li>`)
    .join('');
  const module1 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 01 · Verdict &amp; Evidence</div><span class="pill pill-green">${score}/100</span></div>
      <div class="module-title small">Is This a Real Opportunity or an Expensive Guess?</div>
      <p class="small"><strong>${esc(status)}.</strong> ${para(clip(headline, 260))}</p>
      <ul class="bullet-list tight">${verdictLines}</ul>
    </div>
  `;

  const allRows = asArray(m2.evidenceRows).map(asRecord);
  const alignedRows = allRows.filter((row) =>
    ['aligned', 'strong'].includes(String(row.status ?? '').trim().toLowerCase())
  );
  const gapRows = allRows.filter((row) => !alignedRows.includes(row));
  const selectedRows = gapRows.length
    ? [...alignedRows.slice(0, 2), ...gapRows.slice(0, 1)].slice(0, 3)
    : allRows.slice(0, 3);
  const evidenceRows = selectedRows
    .map(
      (row) =>
        `<tr><td>${para(clip(row.claim, 155))}</td><td>${para(clip(row.observedBehavior, 165))}</td><td>${statusChip(row.status)}</td></tr>`
    )
    .join('');

  const module2 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 02 · Confidence vs Consistency</div><span class="pill pill-orange">Gap ${gap}%</span></div>
      <div class="module-title small">Where Your Story and Buyer Evidence Agree or Separate</div>
      <div class="bar-row" style="grid-template-columns:90px 1fr 34px"><div class="bar-label">Confidence</div><div class="bar-track"><div class="bar-fill" style="width:${confidence}%;background:#D9A441"></div></div><div class="bar-value">${confidence}%</div></div>
      <div class="bar-row" style="grid-template-columns:90px 1fr 34px"><div class="bar-label">Observed</div><div class="bar-track"><div class="bar-fill" style="width:${consistency}%;background:#1E3A5F"></div></div><div class="bar-value">${consistency}%</div></div>
      <div class="tiny muted" style="margin:4px 0 6px">${para(clip(m2.temporalDecaySummary, 130))}</div>
      <table><thead><tr><th style="width:35%">Claim</th><th style="width:50%">Observed Buyer Evidence</th><th style="width:15%">Status</th></tr></thead><tbody>${evidenceRows}</tbody></table>
    </div>
  `;

  const flaws = asArray(m3.flaws).map(asRecord);
  const flawCards = flaws
    .map(
      (flaw) =>
        `<div class="trap-card" style="background:#FEF2F2;border-color:#F6C9C9"><div class="n" style="color:#B91C1C">${esc(flaw.severity || 'Risk')}</div><h4>${esc(flaw.title)}</h4><div class="small"><strong>Evidence.</strong> ${para(flaw.sourceEvidence)}</div><div class="small" style="margin-top:3px"><strong>45-day damage.</strong> ${para(flaw.day45Damage)}</div></div>`
    )
    .join('');
  const module3 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 03 · Model Flaws</div><span class="pill pill-red">45-Day Damage</span></div>
      <div class="module-title small">The Structural Flaws That Burn Capital Before Proof</div>
      <div class="${flaws.length > 1 ? 'grid2' : ''}">${flawCards}</div>
    </div>
  `;

  const unitEconomics = asRecord(m4.unitEconomics);
  const unitTiles = `
    <div class="grid4" style="margin-top:6px">
      <div class="soft-cream"><div class="kicker-line">Selling Price</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.sellingPricePkr)}</div></div>
      <div class="soft-cream"><div class="kicker-line">Unit Cost</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.unitCostPkr)}</div></div>
      <div class="soft-cream"><div class="kicker-line">Gross Margin</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.grossMarginPercent)}</div></div>
      <div class="soft-cream"><div class="kicker-line">Target CAC</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.targetCacPkr)}</div></div>
    </div>
  `;
  const module4 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 04 · Re-Engineered Model</div><span class="pill pill-gold">${esc(m4.stepsBadge)}</span></div>
      <div class="module-title small">${esc(m4.reEngineeredModel)}</div>
      <div class="grid2">
        <div class="soft-grey"><div class="kicker-line">Original Raw Model</div><div class="tiny" style="margin-top:3px">${para(clip(m4.originalRawModel, 260))}</div></div>
        <div class="soft-green"><div class="kicker-line" style="color:#166534">Re-Engineered Model</div><div class="tiny" style="margin-top:3px">${para(clip(m4.modelShiftSummary, 260))}</div></div>
      </div>
      ${unitTiles}
      <div class="soft-yellow" style="margin-top:6px"><strong>Pre-order structure.</strong> ${para(unitEconomics.preOrderStructure)}</div>
    </div>
  `;

  const module5 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 05 · Capital Runway Simulator</div><span class="pill pill-navy">Burn ${num(burn)}/mo</span></div>
      <div class="module-title small">How Long Your Money Survives — Before and After the Rebuild</div>
      <div class="grid4">
        <div class="soft-cream"><div class="kicker-line">Starting Capital</div><div class="tiny" style="font-weight:800">${num(capital)}</div></div>
        <div class="soft-cream"><div class="kicker-line">Monthly Burn</div><div class="tiny" style="font-weight:800">${num(burn)}</div></div>
        <div class="soft-pink"><div class="kicker-line" style="color:#B91C1C">Current Runway</div><div class="tiny" style="font-weight:800">${esc(runway)}</div></div>
        <div class="soft-green"><div class="kicker-line" style="color:#166534">Pivoted Runway</div><div class="tiny" style="font-weight:800">${esc(pivoted)}</div></div>
      </div>
      <div class="tiny muted" style="margin-top:5px">Capital half-life: ${esc(halfLife)} days → ${esc(pivotedHalf)} days after the lean rebuild.</div>
      <div class="soft-grey" style="margin-top:5px"><strong>Simulator note.</strong> ${para(m5.simulatorNote)}</div>
    </div>
  `;

  const testSteps = asArray(m6.steps)
    .slice(0, 3)
    .map((raw) => {
      const step = asRecord(raw);
      return `<div class="phase"><div class="h">${esc(step.dayRange)}</div>${ul([clip(step.action, 180), `Pass: ${String(step.passSignal ?? '')}`], 'tight')}</div>`;
    })
    .join('');
  const module6 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 06 · The 14-Day Smoke Test</div><span class="pill pill-orange">${esc(testBudget)}</span></div>
      <div class="module-title small">${esc(m6.experimentTitle)}</div>
      <div class="soft-amber" style="margin-bottom:6px"><strong>Budget cap.</strong> ${para(m6.budgetCapNote)}</div>
      <div class="grid3">${testSteps}</div>
    </div>
  `;

  const phaseCards = asArray(m7.phases)
    .slice(0, 3)
    .map((raw) => {
      const phase = asRecord(raw);
      return `<div class="phase"><div class="h">${esc(phase.phaseLabel)}</div><div class="tiny" style="color:#B45309;font-weight:700;margin-bottom:2px">${para(clip(phase.focus, 120))}</div>${ul(asArray(phase.tasks).slice(0, 4).map((task) => clip(task, 120)), 'tight')}</div>`;
    })
    .join('');
  const redFlags = asArray(m7.stopLossRedFlags)
    .map((flag) => `<li>${para(flag)}</li>`)
    .join('');
  const module7 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 07 · 90-Day Scale or Stop</div><span class="pill pill-red">Stop-Loss Active</span></div>
      <div class="module-title small">Proof → Delivery → Scale, With a Hard Stop Rule</div>
      <div class="grid3">${phaseCards}</div>
      <div class="soft-pink" style="margin-top:7px"><div class="kicker-line" style="color:#B91C1C">Stop-Loss Red Flags</div><ul class="bullet-list tight">${redFlags}</ul><div class="tiny" style="margin-top:3px"><strong>Trigger rule.</strong> ${para(m7.stopLossTriggerRule)}</div></div>
    </div>
  `;

  const deals = asArray(m8.deals).map(asRecord);
  const primaryDeal = deals[0] || {};
  const compDeal = deals[1] || {};
  const outcomes = asArray(m8.outcomes)
    .slice(0, 3)
    .map((item) => `<li>${para(item)}</li>`)
    .join('');
  const module8 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 08 · Smart Learning (Recommended Support)</div><span class="pill pill-gold">Counseling Session</span></div>
      <div class="module-title small">The Skill Layer That Stops the Leakage</div>
      <div class="grid2" style="align-items:start">
        <div class="soft-cream"><div class="kicker-line">Primary Recommendation</div><div style="font-size:10.5pt;font-weight:800;color:#0E1B2E;margin:3px 0 4px">${esc(m8.recommendedTrackTitle)}</div><p class="small">${para(clip(m8.whyThisStopsLoss, 220))}</p><ul class="bullet-list tight">${outcomes}</ul><div class="tiny muted" style="margin-top:4px">${esc(m8.certificateNote)}</div></div>
        <div>
          <div class="soft-grey"><div class="kicker-line">Complementary Layer</div><div style="font-size:9.6pt;font-weight:800;color:#0E1B2E;margin:3px 0 4px">${esc(compDeal.title)}</div><div class="tiny">${para(clip(asArray(compDeal.essentialReasons).join(' '), 240))}</div></div>
          <div class="soft-yellow" style="margin-top:7px"><div class="kicker-line" style="color:#92400E">Campus Counseling</div><div class="tiny" style="margin-top:3px">${para(((cleanText(primaryDeal.svVipNotice) || cleanText(compDeal.svVipNotice) || '')).replace(/SV-?VIP/gi,'counseling').replace(/\s{2,}/g,' ').trim() || (isRoman ? 'Apni guidance session confirm karne ke liye message karein.' : 'Message to confirm your guidance session.'))}</div><div class="tiny" style="margin-top:3px"><strong>WhatsApp:</strong> 0317-5897243</div></div>
        </div>
      </div>
      <div class="footer-note" style="margin-top:6px">Reality-check sources: World Economic Forum Future of Jobs Report · Pakistan Economic Survey (IT &amp; Digital Exports) · Smart Vision AI 2026 Psychometric Engine.</div>
    </div>
  `;

  const hero = `
    <div class="hero">
      <div class="meta">Licensed Personal Blueprint · ${esc(name)} · Session ${esc(session)} · Unauthorized Resale Prohibited</div>
      <div class="kicker">Smart Vision AI · Master Diagnostic System 2026</div>
      <h1>Idea Validation<br>Report</h1>
      <div class="name">${esc(name)} · ${esc(city)}</div>
      <div class="sub">A 25-answer business diagnostic built from buyer evidence, unit economics, and a 45-day proof contract.</div>
      <div style="margin-bottom:9px"><span class="pill pill-orange">${esc(edition)}</span> <span class="pill pill-navy">Generated ${esc(generated)}</span></div>
      ${heroStats}
    </div>
  `;

  const goldHead = goldHeader({ ...meta, edition });
  const capitalDimension = asRecord(
    (dimensions as AnyRecord).capital_runway
  );
  const dimensionNote = asRecord(capitalDimension.note).en ||
    'Capital and runway decide whether the idea survives long enough to prove demand.';

  const gold = `
    ${goldHead}
    <div class="quote">${para(headline)}</div>
    <div class="card">
      <div class="serif-h">Founder Evidence Scorecard</div>
      ${bars(dimensions)}
      <div class="tiny muted" style="margin-top:4px">Scores are evidence-based, not motivational. The weakest dimension is the first thing to fix.</div>
    </div>
    <div class="grid2">
      <div class="soft-pink card" style="margin:8px 0">
        <div class="serif-h" style="color:#B91C1C">The One Constraint</div>
        <p class="small">${para(dimensionNote)}</p>
        <div class="tiny"><strong>Current runway:</strong> ${esc(runway)} → <strong>Pivoted:</strong> ${esc(pivoted)}</div>
      </div>
      <div class="soft-green card" style="margin:8px 0">
        <div class="serif-h" style="color:#166534">Your 45-Day Proof Contract</div>
        <p class="small">Cap spend at <strong>${esc(testBudget)}</strong>. Do not unlock the remaining capital until paid orders clear.</p>
        <div class="tagcloud">${asArray(m6.steps)
          .slice(0, 3)
          .map((raw) => `<span class="tag">${esc(asRecord(raw).dayRange)}</span>`)
          .join('')}</div>
      </div>
    </div>
    <div class="cta">
      <div class="kicker">Validate with buyers, not with more planning</div>
      <h2>Get a 1-on-1 Counseling Session</h2>
      <p>Bring this dossier, your unit economics, and your first 10 customer objections. Leave with a 14-day test plan and a hard stop-loss rule.</p>
      <div class="btn">Smart Learning Institute · Wah Cantt</div>
      <p class="tiny" style="margin-top:8px;color:#94A3B8">Barrier No. 3, Ahmad Nagar Stop · WhatsApp 0317-5897243 · Ask for a one-on-one counseling session.</p>
    </div>
  `;

  const pages = [
    hero + snapshot + module1 + module2,
    module3 + module4 + module5,
    module6 + module7 + module8,
    gold,
  ];

  return documentShell(`${name} Idea Validation Dossier`, pages, meta, 'idea');
}
