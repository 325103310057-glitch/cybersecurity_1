import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FlaskConical, Shield, Terminal, Users } from 'lucide-react';
import { fetchAdminOverview } from '../services/firestoreService';
import { fetchAdminCyberLabsHealth } from '../services/cyberLabsApi';

export function InstructorConsolePage() {
  const [counts, setCounts] = useState({
    students: 0,
    enrollments: 0,
    exams: 0,
    certs: 0,
    activeLabs: 0,
  });

  useEffect(() => {
    void Promise.all([
      fetchAdminOverview().catch(() => null),
      fetchAdminCyberLabsHealth().catch(() => null),
    ]).then(([ov, labs]) => {
      setCounts({
        students: ov?.users?.length || 0,
        enrollments: ov?.enrollmentsCount || 0,
        exams: ov?.examResultsCount || 0,
        certs: ov?.certificatesCount || 0,
        activeLabs: labs?.activeSessions?.length || 0,
      });
    });
  }, []);

  return (
    <div className="space-y-8 text-[#F2F6F9]">
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8BC7D8]">
          Division P // Instructor Console
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight">
          Educator Oversight Workspace
        </h1>
        <p className="text-xs text-[#A9B8C5] max-w-2xl">
          Consolidated classroom visibility using live Cloud Firestore and Cyber Labs telemetry. Currently gated behind the authorized two-account administrator policy.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 border-t border-l border-[#2A3946] bg-[#121B25]">
        <div className="p-5 border-r border-b border-[#2A3946]">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">Learners</p>
          <p className="font-display text-3xl font-medium tabular-nums mt-1">{counts.students}</p>
        </div>
        <div className="p-5 border-r border-b border-[#2A3946]">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">Enrollments</p>
          <p className="font-display text-3xl font-medium text-[#8BC7D8] tabular-nums mt-1">{counts.enrollments}</p>
        </div>
        <div className="p-5 border-r border-b border-[#2A3946]">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">Active Labs</p>
          <p className="font-display text-3xl font-medium text-[#64B99A] tabular-nums mt-1">{counts.activeLabs}</p>
        </div>
        <div className="p-5 border-r border-b border-[#2A3946]">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">Exam Attempts</p>
          <p className="font-display text-3xl font-medium tabular-nums mt-1">{counts.exams}</p>
        </div>
        <div className="p-5 border-r border-b border-[#2A3946]">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">Certificates</p>
          <p className="font-display text-3xl font-medium text-[#8BC7D8] tabular-nums mt-1">{counts.certs}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#2A3946]">
        <Link to="/admin/cyber-labs" className="p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] space-y-2">
          <Terminal className="w-5 h-5 text-[#8BC7D8]" />
          <h2 className="text-sm font-medium">Monitor Live Lab Sessions</h2>
          <p className="text-xs text-[#A9B8C5]">Inspect running workspaces, capacity, and sandbox audit events.</p>
        </Link>
        <Link to="/admin/users" className="p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] space-y-2">
          <Users className="w-5 h-5 text-[#8BC7D8]" />
          <h2 className="text-sm font-medium">Student Roster</h2>
          <p className="text-xs text-[#A9B8C5]">Review registered accounts and verify strict role separation.</p>
        </Link>
        <Link to="/admin/youtube" className="p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] space-y-2">
          <BookOpen className="w-5 h-5 text-[#8BC7D8]" />
          <h2 className="text-sm font-medium">Curriculum &amp; Video Hub</h2>
          <p className="text-xs text-[#A9B8C5]">Curate verified lecture channels and track course resources.</p>
        </Link>
        <Link to="/admin/audit" className="p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] space-y-2">
          <Shield className="w-5 h-5 text-[#8BC7D8]" />
          <h2 className="text-sm font-medium">Security Audit Trail</h2>
          <p className="text-xs text-[#A9B8C5]">Review administrative mutations and policy enforcement logs.</p>
        </Link>
      </div>

      <div className="border border-[#2A3946] bg-[#121B25] p-5 flex items-start gap-3 text-xs text-[#A9B8C5]">
        <FlaskConical className="w-4 h-4 text-[#8BC7D8] shrink-0 mt-0.5" />
        <span>
          Dedicated non-admin instructor roles require explicit approval and Firestore Security Rules expansion before granting access outside the two authorized administrator accounts.
        </span>
      </div>
    </div>
  );
}
