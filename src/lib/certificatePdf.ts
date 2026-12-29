import { jsPDF } from 'jspdf';
import type { CertificateRecord } from '../../shared/types';

export function downloadCertificatePdf(cert: CertificateRecord): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  // Obsidian Core background
  doc.setFillColor(8, 12, 18);
  doc.rect(0, 0, width, height, 'F');

  // Double hairline Liquid Titanium / Glacial Cyan frame
  doc.setDrawColor(139, 199, 216);
  doc.setLineWidth(1.5);
  doc.rect(34, 34, width - 68, height - 68);
  doc.setLineWidth(0.5);
  doc.setDrawColor(42, 57, 70);
  doc.rect(42, 42, width - 84, height - 84);

  // Minimal geometric V-insignia emblem
  const cx = width / 2;
  doc.setDrawColor(169, 186, 199);
  doc.setLineWidth(0.9);
  doc.line(cx, 62, cx + 16, 68.5);
  doc.line(cx + 16, 68.5, cx + 16, 80);
  doc.line(cx + 16, 80, cx, 91);
  doc.line(cx, 91, cx - 16, 80);
  doc.line(cx - 16, 80, cx - 16, 68.5);
  doc.line(cx - 16, 68.5, cx, 62);
  doc.setDrawColor(242, 246, 249);
  doc.setLineWidth(1.6);
  doc.line(cx - 9, 71, cx, 85);
  doc.line(cx, 85, cx + 9, 71);
  doc.setDrawColor(139, 199, 216);
  doc.setLineWidth(1);
  doc.line(cx - 4.5, 71, cx, 78);
  doc.line(cx, 78, cx + 4.5, 71);

  // Wordmark
  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('D R A Q E N O R', width / 2, 120, { align: 'center' });

  doc.setTextColor(139, 199, 216);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'CYBER INTELLIGENCE ACADEMY · INTELLIGENCE IS THE FIRST LINE OF DEFENCE.',
    width / 2,
    138,
    { align: 'center' }
  );

  // Title
  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(34);
  doc.text('Certificate of Completion', width / 2, 200, { align: 'center' });

  doc.setTextColor(169, 184, 197);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('This confirms that', width / 2, 246, { align: 'center' });

  // Student Name
  doc.setTextColor(139, 199, 216);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(36);
  doc.text(cert.studentName, width / 2, 294, { align: 'center' });

  // Titanium Divider
  doc.setDrawColor(71, 127, 155);
  doc.setLineWidth(0.75);
  doc.line(width / 2 - 170, 308, width / 2 + 170, 308);

  // Course Description
  doc.setTextColor(242, 246, 249);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(
    'has successfully satisfied all curriculum modules and assessment requirements for',
    width / 2,
    346,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(cert.courseTitle, width / 2, 386, { align: 'center' });

  // Footer metadata
  const dateLabel = (() => {
    const raw = cert.issuedAt as { toDate?: () => Date } | string | undefined;
    if (raw && typeof raw === 'object' && typeof raw.toDate === 'function') {
      return raw.toDate().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }
    return new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  })();

  doc.setTextColor(169, 184, 197);
  doc.setFont('courier', 'normal');
  doc.setFontSize(10);
  doc.text(`Issued: ${dateLabel}`, 80, height - 92);
  doc.text(`Verification ID: ${cert.certificateCode}`, width / 2, height - 92, {
    align: 'center',
  });
  doc.text('Status: Verified Record', width - 80, height - 92, {
    align: 'right',
  });

  doc.save(`DRAQENOR-${cert.certificateCode}.pdf`);
}
