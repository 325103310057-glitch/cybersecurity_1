import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { CertificateRecord } from '../../shared/types';
import type { IssuedCertificateRecord } from '../../shared/certificationTypes';

type AnyCert = Omit<CertificateRecord, 'status' | 'issuedAt'> &
  Partial<Omit<IssuedCertificateRecord, 'status' | 'issuedAt'>> & {
    status?: 'valid' | 'revoked' | 'expired';
    issuedAt?: unknown;
  };

export async function generateQrDataUrl(verificationUrl: string): Promise<string> {
  return QRCode.toDataURL(verificationUrl, {
    width: 240,
    margin: 1,
    color: {
      dark: '#080C12',
      light: '#FAFCFD',
    },
    errorCorrectionLevel: 'M',
  });
}

function formatReadableDate(raw: unknown, fallback?: string): string {
  if (raw && typeof raw === 'object' && 'toDate' in raw && typeof (raw as { toDate?: () => Date }).toDate === 'function') {
    return (raw as { toDate: () => Date }).toDate().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
  const source = typeof raw === 'string' ? raw : fallback;
  if (source) {
    const parsed = new Date(source);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
  }
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function downloadCertificatePdf(cert: AnyCert): Promise<void> {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const verifyOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://draqenor.academy';
  const verifyUrl = `${verifyOrigin}/verify?code=${encodeURIComponent(cert.certificateCode)}`;

  // Obsidian Core background
  doc.setFillColor(8, 12, 18);
  doc.rect(0, 0, width, height, 'F');

  // Double hairline Liquid Titanium / Glacial Cyan frame
  doc.setDrawColor(139, 199, 216);
  doc.setLineWidth(1.5);
  doc.rect(32, 32, width - 64, height - 64);
  doc.setLineWidth(0.5);
  doc.setDrawColor(42, 57, 70);
  doc.rect(40, 40, width - 80, height - 80);

  // Subtle corner ticks
  doc.setDrawColor(139, 199, 216);
  doc.setLineWidth(1.2);
  const t = 18;
  doc.line(32, 32 + t, 32, 32);
  doc.line(32, 32, 32 + t, 32);
  doc.line(width - 32 - t, 32, width - 32, 32);
  doc.line(width - 32, 32, width - 32, 32 + t);
  doc.line(32, height - 32 - t, 32, height - 32);
  doc.line(32, height - 32, 32 + t, height - 32);
  doc.line(width - 32 - t, height - 32, width - 32, height - 32);
  doc.line(width - 32, height - 32, width - 32, height - 32 - t);

  // Minimal geometric V-insignia emblem
  const cx = width / 2;
  doc.setDrawColor(169, 186, 199);
  doc.setLineWidth(0.9);
  doc.line(cx, 58, cx + 16, 64.5);
  doc.line(cx + 16, 64.5, cx + 16, 76);
  doc.line(cx + 16, 76, cx, 87);
  doc.line(cx, 87, cx - 16, 76);
  doc.line(cx - 16, 76, cx - 16, 64.5);
  doc.line(cx - 16, 64.5, cx, 58);
  doc.setDrawColor(242, 246, 249);
  doc.setLineWidth(1.6);
  doc.line(cx - 9, 67, cx, 81);
  doc.line(cx, 81, cx + 9, 67);
  doc.setDrawColor(139, 199, 216);
  doc.setLineWidth(1);
  doc.line(cx - 4.5, 67, cx, 74);
  doc.line(cx, 74, cx + 4.5, 67);

  // Wordmark & descriptor
  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('D R A Q E N O R', cx, 114, { align: 'center' });

  doc.setTextColor(139, 199, 216);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('CYBER INTELLIGENCE ACADEMY · INTELLIGENCE IS THE FIRST LINE OF DEFENCE.', cx, 130, {
    align: 'center',
  });

  // Certificate Title
  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(30);
  doc.text(cert.certificateTitle || 'Certificate of Completion', cx, 182, { align: 'center' });

  doc.setTextColor(169, 184, 197);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('This certifies that', cx, 216, { align: 'center' });

  // Student Name
  doc.setTextColor(139, 199, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(34);
  doc.text(cert.studentName, cx, 258, { align: 'center' });

  // Divider
  doc.setDrawColor(71, 127, 155);
  doc.setLineWidth(0.75);
  doc.line(cx - 180, 272, cx + 180, 272);

  // Course Title & Achievement
  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('has satisfied all configured training and practical assessment requirements for', cx, 300, {
    align: 'center',
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(cert.courseTitle, cx, 330, { align: 'center' });

  const achievement =
    cert.achievementDescription ||
    'Completed curriculum modules, hands-on laboratories, and verified assessment objectives.';
  doc.setTextColor(197, 209, 218);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const lines = doc.splitTextToSize(achievement, width - 220);
  doc.text(lines, cx, 354, { align: 'center' });

  // QR Code (bottom-right)
  try {
    const qrDataUrl = await generateQrDataUrl(verifyUrl);
    doc.setFillColor(250, 252, 253);
    doc.rect(width - 148, height - 156, 84, 84, 'F');
    doc.addImage(qrDataUrl, 'PNG', width - 144, height - 152, 76, 76);
    doc.setTextColor(139, 199, 216);
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.5);
    doc.text('SCAN TO VERIFY', width - 106, height - 62, { align: 'center' });
  } catch {
    // non-fatal QR fallback
  }

  // Footer metadata (left & center)
  const issuedDate = formatReadableDate(cert.issuedAt);
  const completionDate = cert.completionDate ? formatReadableDate(cert.completionDate) : issuedDate;
  const sigFp = cert.signature ? cert.signature.slice(0, 16).toUpperCase() : 'LEGACY-RECORD';
  const statusLabel = (cert.status || 'valid').toUpperCase();

  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(cert.issuerName || 'DRAQENOR Academic Governance Board', 68, height - 128);
  doc.setTextColor(169, 184, 197);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(cert.signatoryTitle || 'Authorized Issuer', 68, height - 114);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Certificate ID: ${cert.certificateCode}`, 68, height - 92);
  doc.text(`Completed: ${completionDate}  |  Issued: ${issuedDate}  |  Status: ${statusLabel}`, 68, height - 78);
  doc.text(`Signature FP: ${sigFp}  |  Verify: ${verifyUrl}`, 68, height - 64);

  // Honest non-accreditation disclaimer
  const disclaimer =
    cert.disclaimer ||
    'Issued exclusively by DRAQENOR — Cyber Intelligence Academy. Not a Cisco, government, university, or externally accredited certification.';
  doc.setTextColor(126, 146, 162);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  const dLines = doc.splitTextToSize(disclaimer, width - 240);
  doc.text(dLines, 68, height - 48);

  doc.save(`DRAQENOR-${cert.certificateCode}.pdf`);
}
