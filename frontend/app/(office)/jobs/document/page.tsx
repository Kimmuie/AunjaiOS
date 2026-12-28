"use client";

import { ArrowLeft, Download, Printer } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Customer } from "@/components/customers/shared";
import { DocumentSheet, SHEET_WIDTH } from "@/components/documents/DocumentSheet";
import { newKey, NoteEditor, type NoteRow } from "@/components/documents/NoteEditor";
import { documentTitles, type BusinessProfile, type DocumentKind, type Note, type NotePreset } from "@/components/documents/shared";
import type { JobDetail } from "@/components/jobs/types";
import { toast } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { authed } from "@/lib/session";

export default function DocumentPage() {
  // useSearchParams is only known in the browser, so Next needs a Suspense around it.
  return <Suspense fallback={<p className="text-muted">กำลังโหลด…</p>}><Loader /></Suspense>;
}

function Loader() {
  const params = useSearchParams();
  const id = params.get("job") ?? "";
  const kind: DocumentKind = params.get("kind") === "receipt" ? "Receipt" : "Quotation";
  // key: another job or kind starts again with empty state
  return <DocumentView key={`${id}${kind}`} id={id} kind={kind} />;
}

type Data = { job: JobDetail; customer: Customer; seller: BusinessProfile; presets: NotePreset[] };

// A full-size copy of the sheet waits off screen: it is what gets printed and turned into a PDF.
// On paper everything else in <body> is hidden.
// Next keeps a page you left in the DOM with display:none, so the rules apply only while this page is showing.
const shown = 'body:has(#document-view:not([style*="display: none"]))';
const printCss = `
#print-sheet { position: fixed; left: -10000px; top: 0 }
@media print {
  @page { size: A4; margin: 0 }
  ${shown} { background: white }
  ${shown} > :not(#print-sheet) { display: none !important }
  ${shown} > #print-sheet { position: static; -webkit-print-color-adjust: exact; print-color-adjust: exact }
}`;

function DocumentView({ id, kind }: { id: string; kind: DocumentKind }) {
  const [data, setData] = useState<Data>();
  const [rows, setRows] = useState<NoteRow[]>([]);
  const [scale, setScale] = useState(1);
  const [downloading, setDownloading] = useState(false);
  const fullSize = useRef<HTMLDivElement>(null); // wraps the off-screen copy
  const saved = useRef(""); // the notes the server has
  const queue = useRef(Promise.resolve()); // saves run one after another
  const box = useRef<HTMLDivElement>(null);
  const notesPath = `/jobs/${id}/notes/${kind}`;

  useEffect(() => {
    (async () => {
      const job = await authed<JobDetail>(`/jobs/${id}`);
      const [customer, profiles, presets, notes] = await Promise.all([
        authed<Customer>(`/customers/${job.customerId}`),
        authed<BusinessProfile[]>("/settings/documents/profiles"),
        authed<NotePreset[]>("/settings/documents/notes"),
        authed<Note[]>(notesPath),
      ]);
      saved.current = JSON.stringify(notes);
      setRows(notes.map((n) => ({ ...n, key: newKey(), custom: !presets.some((p) => p.text === n.text) })));
      setData({ job, customer, seller: profiles.find((p) => p.customerType === customer.type)!, presets });
      if (job.items.some((i) => i.unitPrice === 0)) toast("มีรายการที่ยังไม่มีราคา กรุณาตรวจสอบก่อนส่งเอกสาร");
    })().catch((e: Error) => toast(e.message));
  }, [id, notesPath]);

  // Shrink the A4 sheet to fit narrow screens.
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([e]) => e.contentRect.width && setScale(Math.min(1, e.contentRect.width / SHEET_WIDTH)));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [data]);

  function save(list: NoteRow[]) {
    const notes = list.filter((r) => r.text.trim()).map((r) => ({ text: r.text.trim(), color: r.color }));
    const body = JSON.stringify(notes);
    queue.current = queue.current.then(async () => {
      if (body === saved.current) return;
      await authed(notesPath, { method: "PUT", body });
      saved.current = body;
    }).catch((e: Error) => toast(e.message));
  }

  // Saves shortly after you stop typing.
  useEffect(() => {
    if (!data) return;
    const timer = setTimeout(() => save(rows), 600);
    return () => clearTimeout(timer);
  }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps -- only a change of notes should save

  const fileName = () => `${documentTitles[kind].thai}_${data!.job.jobNumber ?? "Draft"}_${new Date().toLocaleDateString("en-GB").replaceAll("/", "")}`;

  function print() {
    save(rows);
    const title = document.title;
    document.title = fileName(); // used if you choose "Save as PDF" in the print window
    addEventListener("afterprint", () => { document.title = title; }, { once: true });
    window.print();
  }

  // Draws the sheet as a picture and puts it on A4 pages, so the browser saves the file without asking.
  async function download() {
    save(rows);
    setDownloading(true);
    try {
      // Loaded only when needed: these two libraries are large.
      const [{ toCanvas }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
      const picture = await toCanvas(fullSize.current!.querySelector("article")!, { pixelRatio: 2, backgroundColor: "white", style: { border: "0" } });
      const image = picture.toDataURL("image/jpeg", 0.95);
      const pdf = new jsPDF({ unit: "mm", format: "a4" });
      const height = (picture.height * 210) / picture.width; // A4 is 210 x 297 mm
      // A long document continues on further pages: the same picture, moved up one page at a time.
      for (let top = 0; top === 0 || height - top > 1; top += 297) {
        if (top > 0) pdf.addPage();
        pdf.addImage(image, "JPEG", 0, -top, 210, height);
      }
      pdf.save(`${fileName()}.pdf`);
    } catch {
      toast("สร้างไฟล์ PDF ไม่สำเร็จ ลองใช้ปุ่มพิมพ์แทน");
    }
    setDownloading(false);
  }

  const sheet = data && <DocumentSheet kind={kind} job={data.job} customer={data.customer} seller={data.seller} notes={rows} />;

  return (
    <div id="document-view" className="grid content-start gap-4 lg:-m-6 lg:h-dvh lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-0">
      <div className="space-y-2 lg:col-start-2 lg:row-start-1 lg:border-l lg:border-b lg:border-line lg:bg-white lg:p-5">
        <div>
          <h1 className="text-xl font-bold">{documentTitles[kind].thai}</h1>
          <p className="text-sm text-muted">{data ? `#${data.job.jobNumber ?? "Draft"}` : "กำลังโหลด…"}</p>
        </div>
      </div>

      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:overflow-y-auto lg:p-6">
        <div ref={box}>
          <div className="mx-auto w-fit" style={{ zoom: scale }}>{sheet}</div>
        </div>
      </div>

      {data && (
        <div className="flex flex-col gap-4 lg:col-start-2 lg:row-start-2 lg:min-h-0 lg:border-l lg:border-line lg:bg-white lg:pb-5">
          <div className="pt-4 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-5">
            <NoteEditor rows={rows} presets={data.presets} onChange={setRows} />
          </div>
          <div className="flex gap-2 flex-col lg:px-5">
            <Button variant="secondary" onClick={print} className="flex items-center justify-center gap-2"><Printer size={16} />พิมพ์ (Print)</Button>
            <Button onClick={download} disabled={downloading} className="flex items-center justify-center gap-2">
              <Download size={16} />{downloading ? "กำลังสร้างไฟล์…" : "ดาวน์โหลด (Download PDF)"}
            </Button>
          </div>
        </div>
      )}

      {sheet && createPortal(<div id="print-sheet" ref={fullSize} aria-hidden><style>{printCss}</style>{sheet}</div>, document.body)}
    </div>
  );
}