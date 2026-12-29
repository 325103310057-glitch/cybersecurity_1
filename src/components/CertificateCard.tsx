import { useEffect, useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { DraqenorLogo } from './DraqenorLogo';
import { generateQrDataUrl } from '../lib/certificatePdf';
import type { CertificateRecord } from '../../shared/types';
import type { IssuedCertificateRecord } from '../../shared/certificationTypes';

type PreviewCert = Omit<CertificateRecord, 'status' | 'issuedAt'> &
  Partial<Omit<IssuedCertificateRecord, 'status' | 'issuedAt'>> & {
    status?: 'valid' | 'revoked' | 'expired';
    issuedAt?: unknown;
  };

interface CertificateCardProps {
  cert: PreviewCert;
  compact?: boolean;
}

function formatDate(raw: unknown): string {
  if (raw && typeof raw === 'object' && 'toDate' in raw && typeof (raw as { toDate?: () => Date }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
  if (typeof raw === 'string') {
    const d = new Date(raw);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }
  }
  return new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function CertificateCard({ cert, compact = false }: CertificateCardProps) {
  const [qrUrl, setQrUrl] = useState<string>('');
  const verifyOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://draqenor.academy';
  const verifyUrl = `${verifyOrigin}/verify?code=${encodeURIComponent(cert.certificateCode)}`;

  useEffect(() => {
    let active = true;
    void generateQrDataUrl(verifyUrl)
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  const status = cert.status || 'valid';
  const statusColor =
    status === 'valid'
      ? 'text-[#64B99A] border-[#64B99A]/40 bg-[#64B99A]/10'
      : status === 'revoked'
        ? 'text-[#D97979] border-[#D97979]/40 bg-[#D97979]/10'
        : 'text-[#D6A75D] border-[#D6A75D]/40 bg-[#D6A75D]/10';

  return (
    <div
      className={`relative bg-[#080C12] text-[#F2F6F9] border border-[#8BC7D8]/60 print:border-[#080C12] ${
        compact ? 'p-6' : 'p-8 sm:p-12'
      }`}
    >
      <div className="border border-[#2A3946] p-6 sm:p-10 space-y-8 relative">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <DraqenorLogo variant="symbol" theme="dark" size="sm" />
            <div>
              <p className="font-display text-lg tracking-[0.26em] font-semibold text-[#F2F6F9]">
                DRAQENOR
              </p>
              <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-[#8BC7D8]">
                CYBER INTELLIGENCE ACADEMY
              </p>
            </div>
          </div>

          <div className={`inline-flex items-center gap-1.5 px-3 py-1 border font-mono text-[10px] uppercase tracking-[0.14em] ${statusColor}`}>
            {status === 'valid' ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5" />
            )}
            <span>{status}</span>
          </div>
        </div>

        {/* Center Body */}
        <div className="text-center space-y-4 py-4">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.24em] text-[#A9B8C5]">
            <Award className="w-3.5 h-3.5 text-[#8BC7D8]" />
            <span>{cert.certificateTitle || 'Certificate of Completion'}</span>
          </div>
          <p className="text-xs text-[#A9B8C5]">This certifies that</p>
          <h2 className={`font-display font-medium text-[#8BC7D8] ${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'}`}>
            {cert.studentName}
          </h2>
          <div className="w-48 h-px bg-[#477F9B]/70 mx-auto" />
          <p className="text-xs text-[#A9B8C5]">
            has successfully completed all configured requirements for
          </p>
          <h3 className={`font-display font-medium text-[#F2F6F9] ${compact ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl'}`}>
            {cert.courseTitle}
          </h3>
          {cert.achievementDescription && (
            <p className="text-xs text-[#C5D1DA] max-w-2xl mx-auto leading-relaxed">
              {cert.achievementDescription}
            </p>
          )}
        </div>

        {/* Footer with Issuer, Metadata & Scannable QR */}
        <div className="pt-6 border-t border-[#2A3946] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2 text-xs">
            <div>
              <p className="font-medium text-[#F2F6F9]">
                {cert.issuerName || 'DRAQENOR Academic Governance Board'}
              </p>
              <p className="text-[11px] text-[#A9B8C5]">
                {cert.signatoryTitle || 'Director of Cyber Intelligence Education'}
              </p>
            </div>
            <div className="font-mono text-[10px] text-[#A9B8C5] space-y-0.5">
              <p className="text-[#8BC7D8]">ID: {cert.certificateCode}</p>
              <p>
                Completed: {cert.completionDate ? formatDate(cert.completionDate) : formatDate(cert.issuedAt)}
                {' · '}Issued: {formatDate(cert.issuedAt)}
                {cert.expiresAt ? ` · Expires: ${formatDate(cert.expiresAt)}` : ''}
              </p>
              {cert.signature && (
                <p className="inline-flex items-center gap-1 text-[#64B99A]">
                  <CheckCircle2 className="w-3 h-3" />
                  SHA-256 Sig FP: {cert.signature.slice(0, 16).toUpperCase()}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-1.5 shrink-0">
            {qrUrl ? (
              <div className="p-1.5 bg-[#FAFCFD] border border-[#8BC7D8]/40">
                <img src={qrUrl} alt={`Verification QR for ${cert.certificateCode}`} className="w-20 h-20 block" />
              </div>
            ) : (
              <div className="w-20 h-20 border border-[#2A3946] flex items-center justify-center font-mono text-[9px] text-[#A9B8C5]">
                QR...
              </div>
            )}
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#8BC7D8]">
              Scan to Verify
            </span>
          </div>
        </div>

        {/* Non-Accreditation Notice */}
        <p className="text-[10px] text-[#7E92A2] leading-relaxed border-t border-[#2A3946]/60 pt-3">
          {cert.disclaimer ||
            'Issued exclusively by DRAQENOR — Cyber Intelligence Academy as an internal record of training completion. This is not a Cisco, government, university, or externally accredited certification.'}
        </p>
      </div>
    </div>
  );
}
