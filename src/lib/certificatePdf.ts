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

  // Obsidian noir background
  doc.setFillColor(16, 16, 16);
  doc.rect(0, 0, width, height, 'F');

  // Double hairline champagne gold frame
  doc.setDrawColor(199, 168, 117);
  doc.setLineWidth(1.5);
  doc.rect(34, 34, width - 68, height - 68);
  doc.setLineWidth(0.5);
  doc.setDrawColor(128, 102, 74);
  doc.rect(42, 42, width - 84, height - 84);

  // Wordmark
  doc.setTextColor(199, 168, 117);
  doc.setFont('times', 'normal');
  doc.setFontSize(22);
  doc.text('OBSIDIAN', width / 2, 108, { align: 'center' });

  doc.setTextColor(184, 176, 163);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('THE DIGITAL INTELLIGENCE EXPERIENCE', width / 2, 128, {
    align: 'center',
  });

  // Title
  doc.setTextColor(242, 235, 221);
  doc.setFont('times', 'normal');
  doc.setFontSize(34);
  doc.text('Certificate of Completion', width / 2, 200, { align: 'center' });

  doc.setTextColor(184, 176, 163);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('This confirms that', width / 2, 246, { align: 'center' });

  // Student Name
  doc.setTextColor(199, 168, 117);
  doc.setFont('times', 'bold');
  doc.setFontSize(36);
  doc.text(cert.studentName, width / 2, 294, { align: 'center' });

  // Underline
  doc.setDrawColor(128, 102, 74);
  doc.setLineWidth(0.75);
  doc.line(width / 2 - 170, 308, width / 2 + 170, 308);

  // Course Description
  doc.setTextColor(242, 235, 221);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(
    'has successfully satisfied all curriculum modules and assessment requirements for',
    width / 2,
    346,
    { align: 'center' }
  );

  doc.setFont('times', 'normal');
  doc.setFontSize(24);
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

  doc.setTextColor(184, 176, 163);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Issued: ${dateLabel}`, 80, height - 92);
  doc.text(`Verification ID: ${cert.certificateCode}`, width / 2, height - 92, {
    align: 'center',
  });
  doc.text('Status: Verified Record', width - 80, height - 92, {
    align: 'right',
  });

  doc.save(`OBSIDIAN-${cert.certificateCode}.pdf`);
}
