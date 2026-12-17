import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface PDFOptions {
  filename: string;
  margin?: number | undefined;
  format?: 'a4' | 'letter' | undefined;
  orientation?: 'portrait' | 'landscape' | undefined;
  /** Force everything onto a single page, scaling down to fit if needed */
  singlePage?: boolean | undefined;
}

/**
 * Generate a PDF from HTML content string
 * Uses jspdf + html2canvas for secure PDF generation
 */
export async function generatePDFFromHTML(
  htmlContent: string,
  options: PDFOptions
): Promise<void> {
  const {
    filename,
    margin = 10,
    format = 'a4',
    orientation = 'portrait',
    singlePage = false
  } = options;

  // Create a temporary container for the HTML
  const container = document.createElement('div');
  container.innerHTML = htmlContent;
  container.style.position = 'absolute';
  container.style.left = '-9999px';
  container.style.top = '0';
  container.style.width = format === 'a4' ? '210mm' : '8.5in';
  container.style.background = 'white';
  document.body.appendChild(container);

  try {
    // Render HTML to canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    });

    // Calculate dimensions
    const imgData = canvas.toDataURL('image/jpeg', 0.98);
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const maxWidth = pageWidth - margin * 2;
    const maxHeight = pageHeight - margin * 2;
    const imgWidth = maxWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    if (singlePage) {
      // Scale down proportionally so everything fits on one page (front only)
      const ratio = imgHeight > maxHeight ? maxHeight / imgHeight : 1;
      const finalWidth = imgWidth * ratio;
      const finalHeight = imgHeight * ratio;
      const x = (pageWidth - finalWidth) / 2;
      pdf.addImage(imgData, 'JPEG', x, margin, finalWidth, finalHeight);
    } else {
      let heightLeft = imgHeight;
      let position = margin;

      // Add first page
      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= maxHeight;

      // Add additional pages if needed
      while (heightLeft > 0) {
        position = heightLeft - imgHeight + margin;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
        heightLeft -= maxHeight;
      }
    }

    pdf.save(filename);
  } finally {
    // Clean up
    document.body.removeChild(container);
  }
}
