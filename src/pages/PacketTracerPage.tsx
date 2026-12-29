import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Network,
  ShieldAlert,
  Timer,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { PtTopologyViewer } from '../components/PtTopologyViewer';
import {
  checkCourseCertEligibility,
  evaluateAndIssueCertificateApi,
  fetchMyPacketTracerProgress,
  fetchPacketTracerCatalog,
  submitPacketTracerAssessment,
  submitPacketTracerLabFile,
} from '../services/platformExtensionsApi';
import type { CertificateEligibilityResult } from '../../shared/certificationTypes';
import type {
  PtAssessmentResult,
  PtCurriculumLevel,
  PtSubmissionRecord,
  PublicPacketTracerLab,
  PublicPtAssessment,
} from '../../shared/packetTracerTypes';

export function PacketTracerPage() {
  const { user, profile } = useAuth();
  const [officialUrls, setOfficialUrls] = useState({
    intro: 'https://www.netacad.com/courses/getting-started-cisco-packet-tracer',
    downloads: 'https://www.netacad.com/resources/lab-downloads',
  });
  const [curriculum, setCurriculum] = useState<PtCurriculumLevel[]>([]);
  const [labs, setLabs] = useState<PublicPacketTracerLab[]>([]);
  const [assessments, setAssessments] = useState<PublicPtAssessment[]>([]);
  const [selectedLabId, setSelectedLabId] = useState<string>('pt-lab-001');
  const [activeTab, setActiveTab] = useState<'labs' | 'curriculum' | 'assessment' | 'submissions'>('labs');
  const [submissions, setSubmissions] = useState<PtSubmissionRecord[]>([]);
  const [completedLabIds, setCompletedLabIds] = useState<string[]>([]);
  const [eligibility, setEligibility] = useState<CertificateEligibilityResult | null>(null);

  // Submission upload state
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Timed assessment state
  const [assessmentStarted, setAssessmentStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [assessmentResult, setAssessmentResult] = useState<PtAssessmentResult | null>(null);
  const [grading, setGrading] = useState(false);

  // Certificate action state
  const [certBusy, setCertBusy] = useState(false);
  const [certMsg, setCertMsg] = useState('');

  useEffect(() => {
    void fetchPacketTracerCatalog()
      .then((cat) => {
        setOfficialUrls(cat.officialUrls);
        setCurriculum(cat.curriculum);
        setLabs(cat.labs);
        setAssessments(cat.assessments);
        if (cat.labs.length > 0 && !cat.labs.some((l) => l.id === selectedLabId)) {
          setSelectedLabId(cat.labs[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const refreshUserState = async () => {
    if (!user) {
      setSubmissions([]);
      setCompletedLabIds([]);
      setEligibility(null);
      return;
    }
    try {
      const prog = await fetchMyPacketTracerProgress();
      setSubmissions(prog.submissions);
      setCompletedLabIds(prog.summary.completedLabIds);
      const elig = await checkCourseCertEligibility({
        courseId: 'course-cisco-packet-tracer',
        studentName: profile?.displayName || user.displayName || 'DRAQENOR Student',
      });
      setEligibility(elig);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    void refreshUserState();
  }, [user, profile?.displayName]);

  useEffect(() => {
    if (!assessmentStarted || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [assessmentStarted, secondsLeft]);

  const selectedLab = useMemo(
    () => labs.find((l) => l.id === selectedLabId) || labs[0],
    [labs, selectedLabId]
  );

  const primaryAssessment = assessments[0];

  const handleFileUpload = async (file: File | null) => {
    if (!file || !selectedLab) return;
    if (!user) {
      setUploadMsg({ kind: 'err', text: 'Please sign in before uploading a lab submission.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadMsg({ kind: 'err', text: 'File exceeds the 5 MB upload limit.' });
      return;
    }
    setUploading(true);
    setUploadMsg(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const raw = String(reader.result || '');
          const idx = raw.indexOf(',');
          resolve(idx >= 0 ? raw.slice(idx + 1) : raw);
        };
        reader.onerror = () => reject(new Error('Could not read file.'));
        reader.readAsDataURL(file);
      });
      const sub = await submitPacketTracerLabFile(selectedLab.id, file.name, base64);
      setUploadMsg({ kind: 'ok', text: sub.validationSummary });
      await refreshUserState();
    } catch (err) {
      setUploadMsg({ kind: 'err', text: (err as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const handleStartAssessment = () => {
    if (!primaryAssessment) return;
    setAssessmentResult(null);
    setAnswers({});
    setSecondsLeft(primaryAssessment.durationMinutes * 60);
    setAssessmentStarted(true);
  };

  const handleSubmitAssessment = async () => {
    if (!primaryAssessment || !user) return;
    setGrading(true);
    try {
      const result = await submitPacketTracerAssessment(primaryAssessment.id, answers);
      setAssessmentResult(result);
      setAssessmentStarted(false);
      await refreshUserState();
    } catch (err) {
      setCertMsg((err as Error).message);
    } finally {
      setGrading(false);
    }
  };

  const handleCheckAndIssueCert = async () => {
    if (!user) return;
    setCertBusy(true);
    setCertMsg('');
    try {
      const outcome = await evaluateAndIssueCertificateApi({
        courseId: 'course-cisco-packet-tracer',
        studentName: profile?.displayName || user.displayName || 'DRAQENOR Student',
      });
      setEligibility(outcome.eligibility);
      if (outcome.issued && outcome.certificate) {
        setCertMsg(
          `Certificate issued automatically: ${outcome.certificate.certificateCode}. View it inside My Certificates.`
        );
      } else if (outcome.alreadyIssued && outcome.certificate) {
        setCertMsg(`Active certificate already issued: ${outcome.certificate.certificateCode}.`);
      } else {
        setCertMsg('Complete all remaining requirements listed below to trigger automatic issuance.');
      }
    } catch (err) {
      setCertMsg((err as Error).message);
    } finally {
      setCertBusy(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-dvh">
      {/* Header */}
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
                <Network className="w-4 h-4 shrink-0" />
                <span>DRAQENOR Cyber Labs // Official Desktop Integration</span>
              </div>
              <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight">
                DRAQENOR Networking Lab
              </h1>
              <p className="font-mono text-xs tracking-[0.16em] uppercase text-[#C5D1DA]">
                Powered by Cisco Packet Tracer
              </p>
              <p className="text-sm text-[#A9B8C5] leading-relaxed">
                Complete 8 progressive networking levels and 15 hands-on Cisco IOS exercises using your own eligible installation of the official Cisco Packet Tracer desktop application. DRAQENOR provides structured manuals, IOS starter configurations, instructional topologies, submission tracking, assessments, and completion certificates.
              </p>
            </div>

            <div className="border border-[#2A3946] bg-[#121B25] p-5 space-y-3 w-full lg:w-auto lg:min-w-[290px]">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                Official Cisco Resources
              </p>
              <div className="flex flex-col gap-2">
                <a
                  href={officialUrls.downloads}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-3 px-3.5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5]"
                >
                  <span>Download Cisco Packet Tracer</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={officialUrls.intro}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-between gap-3 px-3.5 py-2 border border-[#2A3946] text-xs text-[#F2F6F9] hover:border-[#8BC7D8]"
                >
                  <span>Getting Started Guide (NetAcad)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <p className="text-[10px] text-[#7E92A2] leading-relaxed">
                DRAQENOR does not redistribute or embed Cisco&apos;s proprietary software and is not an official Cisco Networking Academy partner.
              </p>
            </div>
          </div>

          {/* 4-Step Workflow Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#2A3946] bg-[#121B25]/80 text-xs">
            {[
              ['01', 'Install Official App', 'Download from Cisco NetAcad & sign in with your eligible Cisco account.'],
              ['02', 'Download Lab Kit', 'Grab the lab manual (.md), IOS starter config (.cfg), and topology spec (.json).'],
              ['03', 'Build & Configure', 'Construct the network in Packet Tracer, configure IOS, and save your .pkt or .cfg.'],
              ['04', 'Submit & Certify', 'Upload your work for automated IOS check or instructor review toward certification.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="p-4 border-r border-b border-[#2A3946] space-y-1">
                <p className="font-mono text-[10px] text-[#8BC7D8]">{num}</p>
                <p className="font-medium text-[#F2F6F9]">{title}</p>
                <p className="text-[11px] text-[#A9B8C5] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>

          {/* Tab Navigation */}
          <div className="flex flex-wrap gap-2 pt-2">
            {[
              { id: 'labs', label: `Practical Labs (${labs.length})` },
              { id: 'curriculum', label: `8-Level Roadmap (${curriculum.length})` },
              { id: 'assessment', label: 'Timed Practical Assessment' },
              { id: 'submissions', label: `My Submissions & Certificate (${submissions.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-4 py-2 font-mono text-xs border transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#8BC7D8] text-[#080C12] border-[#8BC7D8] font-semibold'
                    : 'bg-[#121B25] text-[#C5D1DA] border-[#2A3946] hover:border-[#8BC7D8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
        {/* LABS TAB */}
        {activeTab === 'labs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Lab Catalog Sidebar */}
            <div className="lg:col-span-4 space-y-2 max-h-[820px] overflow-y-auto pr-1">
              {labs.map((lab) => {
                const active = selectedLab?.id === lab.id;
                const done = completedLabIds.includes(lab.id);
                return (
                  <button
                    key={lab.id}
                    type="button"
                    onClick={() => {
                      setSelectedLabId(lab.id);
                      setUploadMsg(null);
                    }}
                    className={`w-full text-left p-4 border transition-colors cursor-pointer space-y-1.5 ${
                      active
                        ? 'border-[#8BC7D8] bg-[#18212B]'
                        : 'border-[#2A3946] bg-[#121B25] hover:border-[#8BC7D8]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="text-[#8BC7D8]">
                        {lab.code} · LVL {lab.levelNumber}
                      </span>
                      {done ? (
                        <span className="inline-flex items-center gap-1 text-[#64B99A]">
                          <CheckCircle2 className="w-3 h-3" /> Completed
                        </span>
                      ) : (
                        <span className="text-[#A9B8C5]">{lab.difficulty}</span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#F2F6F9]">{lab.title}</p>
                    <p className="text-[11px] text-[#A9B8C5] flex items-center gap-2">
                      <Clock className="w-3 h-3" /> {lab.durationMinutes} min
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Lab Workspace */}
            {selectedLab && (
              <div className="lg:col-span-8 space-y-6">
                <div className="border border-[#2A3946] bg-[#121B25] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2A3946] pb-4">
                    <div className="space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8BC7D8]">
                        {selectedLab.code} · Level {selectedLab.levelNumber} · {selectedLab.difficulty}
                      </p>
                      <h2 className="font-display text-2xl sm:text-3xl font-medium">
                        {selectedLab.title}
                      </h2>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={selectedLab.downloadUrls.manual}
                        download
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#8BC7D8]/50 text-[11px] font-mono text-[#8BC7D8] hover:bg-[#8BC7D8] hover:text-[#080C12]"
                      >
                        <FileText className="w-3.5 h-3.5" /> Manual (.md)
                      </a>
                      <a
                        href={selectedLab.downloadUrls.config}
                        download
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#2A3946] text-[11px] font-mono text-[#F2F6F9] hover:border-[#8BC7D8]"
                      >
                        <FileCode2 className="w-3.5 h-3.5" /> IOS Config (.cfg)
                      </a>
                      <a
                        href={selectedLab.downloadUrls.topology}
                        download
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#2A3946] text-[11px] font-mono text-[#F2F6F9] hover:border-[#8BC7D8]"
                      >
                        <Download className="w-3.5 h-3.5" /> Topology (.json)
                      </a>
                    </div>
                  </div>

                  <p className="text-sm text-[#C5D1DA] leading-relaxed">{selectedLab.summary}</p>

                  <div className="p-3.5 border border-[#D6A75D]/35 bg-[#D6A75D]/10 text-[11px] text-[#E6C78F] flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{selectedLab.activityFileNotice}</span>
                  </div>

                  {/* Interactive Instructional Topology */}
                  <PtTopologyViewer
                    nodes={selectedLab.topology.nodes}
                    edges={selectedLab.topology.edges}
                    vlanSummary={selectedLab.topology.vlanSummary}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    <div className="space-y-2">
                      <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                        Learning Objectives
                      </h3>
                      <ul className="space-y-1.5 text-[#C5D1DA] list-disc pl-4">
                        {selectedLab.objectives.map((o) => (
                          <li key={o}>{o}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                        Required Equipment
                      </h3>
                      <ul className="space-y-1.5 text-[#C5D1DA] list-disc pl-4">
                        {selectedLab.equipment.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                      Step-by-Step Instructions
                    </h3>
                    <ol className="space-y-1.5 text-[#C5D1DA] list-decimal pl-5">
                      {selectedLab.instructions.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                    <div className="space-y-2">
                      <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#64B99A]">
                        Expected Outcome
                      </h3>
                      <ul className="space-y-1.5 text-[#C5D1DA] list-disc pl-4">
                        {selectedLab.expectedOutcome.map((e) => (
                          <li key={e}>{e}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#D6A75D]">
                        Troubleshooting Guidance
                      </h3>
                      <ul className="space-y-1.5 text-[#C5D1DA] list-disc pl-4">
                        {selectedLab.troubleshooting.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Upload Submission Box */}
                  <div className="border-t border-[#2A3946] pt-5 space-y-3">
                    <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                      Submit Completed Activity
                    </h3>
                    <p className="text-xs text-[#A9B8C5]">{selectedLab.submissionInstructions}</p>
                    <p className="text-[11px] text-[#7E92A2]">
                      Text configs (.txt, .cfg, .conf) receive automated Cisco IOS directive checks. Proprietary binary files (.pkt, .pka) are verified by checksum and queued for manual instructor evaluation.
                    </p>
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? 'Uploading & Validating...' : 'Upload .pkt / .pka / .cfg / .txt'}</span>
                      <input
                        type="file"
                        accept=".pkt,.pka,.txt,.cfg,.conf"
                        disabled={uploading}
                        className="hidden"
                        onChange={(e) => void handleFileUpload(e.target.files?.[0] || null)}
                      />
                    </label>
                    {uploadMsg && (
                      <div
                        className={`p-3 border text-xs ${
                          uploadMsg.kind === 'ok'
                            ? 'border-[#64B99A]/45 bg-[#64B99A]/10 text-[#64B99A]'
                            : 'border-[#D97979]/45 bg-[#D97979]/10 text-[#D97979]'
                        }`}
                      >
                        {uploadMsg.text}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 8-LEVEL CURRICULUM ROADMAP */}
        {activeTab === 'curriculum' && (
          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#2A3946]">
            {curriculum.map((lvl) => (
              <div
                key={lvl.id}
                className="p-6 border-r border-b border-[#2A3946] bg-[#121B25] space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8BC7D8]">
                    LEVEL {lvl.levelNumber}
                  </span>
                  <span className="font-mono text-[10px] text-[#A9B8C5]">
                    {lvl.labCodes.join(' · ')}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-medium text-[#F2F6F9]">{lvl.title}</h3>
                <p className="text-xs text-[#A9B8C5] leading-relaxed">{lvl.summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {lvl.topics.map((topic) => (
                    <span
                      key={topic}
                      className="px-2 py-1 border border-[#2A3946] bg-[#080C12] text-[10px] text-[#C5D1DA]"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TIMED PRACTICAL ASSESSMENT */}
        {activeTab === 'assessment' && primaryAssessment && (
          <div className="border border-[#2A3946] bg-[#121B25] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2A3946] pb-4">
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8BC7D8]">
                  Timed Networking Assessment
                </p>
                <h2 className="font-display text-2xl font-medium">{primaryAssessment.title}</h2>
                <p className="text-xs text-[#A9B8C5]">{primaryAssessment.description}</p>
              </div>
              {assessmentStarted && (
                <div className="inline-flex items-center gap-2 px-4 py-2 border border-[#8BC7D8]/50 bg-[#080C12] font-mono text-sm text-[#8BC7D8] tabular-nums">
                  <Timer className="w-4 h-4" />
                  <span>{formatTimer(secondsLeft)}</span>
                </div>
              )}
            </div>

            {!assessmentStarted && !assessmentResult && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-6 font-mono text-xs text-[#C5D1DA]">
                  <span>Questions: {primaryAssessment.questions.length}</span>
                  <span>Total Marks: {primaryAssessment.totalMarks}</span>
                  <span>Pass Score: {primaryAssessment.passPercentage}%</span>
                  <span>Duration: {primaryAssessment.durationMinutes} min</span>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={handleStartAssessment}
                    className="px-6 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer"
                  >
                    Begin Timed Assessment
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="inline-block px-6 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold"
                  >
                    Sign In to Start Assessment
                  </Link>
                )}
              </div>
            )}

            {assessmentStarted && (
              <div className="space-y-6">
                {primaryAssessment.questions.map((q, idx) => (
                  <div key={q.id} className="border border-[#2A3946] bg-[#080C12] p-5 space-y-3">
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#8BC7D8]">
                      <span>
                        Q{idx + 1} · {q.topic}
                      </span>
                      <span>{q.marks} marks</span>
                    </div>
                    <p className="text-sm text-[#F2F6F9]">{q.prompt}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt) => {
                        const chosen = answers[q.id] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            className={`text-left p-3 border text-xs transition-colors cursor-pointer ${
                              chosen
                                ? 'border-[#8BC7D8] bg-[#8BC7D8]/15 text-[#F2F6F9]'
                                : 'border-[#2A3946] bg-[#121B25] text-[#C5D1DA] hover:border-[#8BC7D8]/50'
                            }`}
                          >
                            <span className="font-mono uppercase mr-2 text-[#8BC7D8]">{opt.id}.</span>
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={grading}
                  onClick={() => void handleSubmitAssessment()}
                  className="px-6 py-3 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer"
                >
                  {grading ? 'Grading on Server...' : 'Submit Assessment for Server Grading'}
                </button>
              </div>
            )}

            {assessmentResult && (
              <div className="space-y-4">
                <div
                  className={`p-5 border ${
                    assessmentResult.passed
                      ? 'border-[#64B99A]/50 bg-[#64B99A]/10'
                      : 'border-[#D97979]/50 bg-[#D97979]/10'
                  }`}
                >
                  <p className="font-mono text-xs uppercase text-[#F2F6F9]">
                    Result: {assessmentResult.passed ? 'PASSED' : 'NEEDS REVIEW'} ·{' '}
                    {assessmentResult.score}/{assessmentResult.totalMarks} ({assessmentResult.percentage}%)
                  </p>
                </div>
                <div className="space-y-2">
                  {assessmentResult.breakdown.map((b) => (
                    <div
                      key={b.questionId}
                      className="p-3 border border-[#2A3946] bg-[#080C12] text-xs flex flex-col gap-1"
                    >
                      <span className={b.correct ? 'text-[#64B99A] font-mono' : 'text-[#D97979] font-mono'}>
                        {b.questionId.toUpperCase()} ({b.topic}) — {b.correct ? 'Correct' : `Incorrect (correct: ${b.correctOption.toUpperCase()})`}
                      </span>
                      <span className="text-[#A9B8C5]">{b.explanation}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleStartAssessment}
                  className="px-4 py-2 border border-[#2A3946] text-xs text-[#F2F6F9] hover:border-[#8BC7D8] cursor-pointer"
                >
                  Retake Assessment
                </button>
              </div>
            )}
          </div>
        )}

        {/* SUBMISSIONS & CERTIFICATE ELIGIBILITY */}
        {activeTab === 'submissions' && (
          <div className="space-y-6">
            <div className="border border-[#8BC7D8]/40 bg-[#121B25] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#8BC7D8] font-mono text-[10px] uppercase tracking-[0.2em]">
                    <Award className="w-4 h-4" />
                    <span>Automated Certification Link</span>
                  </div>
                  <h3 className="font-display text-2xl font-medium">
                    Cisco Networking &amp; Packet Tracer Practical Training
                  </h3>
                  <p className="text-xs text-[#A9B8C5]">
                    DRAQENOR-issued completion certificate — not a Cisco certification or Cisco-issued credential.
                  </p>
                </div>
                {user && (
                  <button
                    type="button"
                    disabled={certBusy}
                    onClick={() => void handleCheckAndIssueCert()}
                    className="px-5 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer"
                  >
                    {certBusy ? 'Evaluating...' : 'Evaluate & Claim Certificate'}
                  </button>
                )}
              </div>

              {certMsg && (
                <p className="text-xs font-mono text-[#8BC7D8] border border-[#2A3946] bg-[#080C12] p-3">
                  {certMsg}
                </p>
              )}

              {eligibility && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  {Object.values(eligibility.checks).map((check) => (
                    <div
                      key={check.label}
                      className="p-3 border border-[#2A3946] bg-[#080C12] flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-[#F2F6F9] font-medium">{check.label}</p>
                        <p className="font-mono text-[10px] text-[#A9B8C5]">
                          {check.actual} / {check.required}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-[10px] uppercase ${
                          check.met ? 'text-[#64B99A]' : 'text-[#D6A75D]'
                        }`}
                      >
                        {check.met ? 'Met' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#2A3946] bg-[#121B25] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#2A3946] font-mono text-[10px] uppercase text-[#A9B8C5]">
                    <th className="p-4">Lab</th>
                    <th className="p-4">File</th>
                    <th className="p-4">Attempt</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Validation / Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A3946]">
                  {submissions.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-[#A9B8C5]">
                        No Packet Tracer submissions recorded yet.
                      </td>
                    </tr>
                  ) : (
                    submissions.map((s) => (
                      <tr key={s.id}>
                        <td className="p-4 font-mono text-[#8BC7D8]">{s.labCode}</td>
                        <td className="p-4 text-[#F2F6F9]">
                          {s.originalFileName}
                          <div className="font-mono text-[10px] text-[#7E92A2]">
                            SHA-256: {s.sha256.slice(0, 12)}…
                          </div>
                        </td>
                        <td className="p-4 font-mono">#{s.attemptNumber}</td>
                        <td className="p-4 font-mono text-[11px] uppercase">
                          <span className={s.completed ? 'text-[#64B99A]' : 'text-[#D6A75D]'}>
                            {s.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="p-4 text-[#C5D1DA] max-w-sm">
                          {s.validationSummary}
                          {s.instructorFeedback && (
                            <p className="text-[#8BC7D8] mt-1">Instructor: {s.instructorFeedback}</p>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
