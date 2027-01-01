import { documentTitles, type DocumentKind } from "./shared";

export const documentFileName = (kind: DocumentKind, jobNumber: string | null) =>
  `${documentTitles[kind].thai}_${jobNumber ?? "Draft"}_${new Date().toLocaleDateString("en-GB").replaceAll("/", "")}`;

/** Draws the sheet inside `holder` as a picture on A4 pages, so the browser saves the file without asking. */
export async function downloadPdf(holder: HTMLElement, fileName: string) {
  // Loaded only when needed: these two libraries are large.
  const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  const picture = await toCanvas(holder.querySelector("article")!, { pixelRatio: 2, backgroundColor: "white", style: { border: "0" } });
  const image = picture.toDataURL("image/jpeg", 0.95);
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const height = (picture.height * 210) / picture.width; // A4 is 210 x 297 mm
  // A long document continues on further pages: the same picture, moved up one page at a time.
  for (let top = 0; top === 0 || height - top > 1; top += 297) {
    if (top > 0) pdf.addPage();
    pdf.addImage(image, "JPEG", 0, -top, 210, height);
  }
  pdf.save(`${fileName}.pdf`);
}
