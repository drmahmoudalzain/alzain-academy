export type StudentExportRow = {
  name: string;
  platform_id: string;
  university_id: string;
  email: string;
  phone: string;
  track: string;
  level: string;
  gender: string;
  status: string;
  total_points: number;
  attendance_points: number;
  interaction_points: number;
  assignment_points: number;
  exam_points: number;
  courses: string;
};

export type StudentExportMeta = {
  title: string;
  filters: string;
  generatedAt?: Date;
};

type ExportableStudent = {
  name: string;
  platform_id: string | null;
  university_id: string | null;
  email: string | null;
  phone: string | null;
  track: string | null;
  level: number | null;
  gender: string | null;
  is_active: boolean;
  courses?: string;
  points: {
    total_points: number;
    attendance_points: number;
    interaction_points: number;
    assignment_points: number;
    exam_points: number;
  };
};

const TRACK_LABELS: Record<string, string> = {
  bachelor: "بكالوريوس مشترك",
  bachelor_m: "بكالوريوس · ذكور",
  bachelor_f: "بكالوريوس · إناث",
  equiv: "معادل",
  external: "خارجي",
  grad: "دراسات عليا",
};

const LEVEL_LABELS: Record<number, string> = {
  1: "الأول",
  2: "الثاني",
  3: "الثالث",
  4: "الرابع",
};

export function studentTrackLabel(track: string | null): string {
  if (!track) return "—";
  return TRACK_LABELS[track] ?? track;
}

export function studentLevelLabel(level: number | null): string {
  if (!level) return "—";
  return LEVEL_LABELS[level] ?? String(level);
}

export function studentGenderLabel(gender: string | null): string {
  if (gender === "M") return "ذكر";
  if (gender === "F") return "أنثى";
  return "—";
}

export function toStudentExportRow(student: ExportableStudent): StudentExportRow {
  return {
    name: student.name || "—",
    platform_id: student.platform_id || "—",
    university_id: student.university_id || "—",
    email: student.email || "—",
    phone: student.phone || "—",
    track: studentTrackLabel(student.track),
    level: studentLevelLabel(student.level),
    gender: studentGenderLabel(student.gender),
    status: student.is_active ? "نشط" : "موقوف",
    total_points: student.points.total_points,
    attendance_points: student.points.attendance_points,
    interaction_points: student.points.interaction_points,
    assignment_points: student.points.assignment_points,
    exam_points: student.points.exam_points,
    courses: student.courses || "—",
  };
}

type ExportColumn = {
  key: keyof StudentExportRow;
  header: string;
  width: number;
  numeric?: boolean;
};

const BASE_COLUMNS: ExportColumn[] = [
  { key: "name", header: "الاسم", width: 28 },
  { key: "platform_id", header: "رمز المنصة", width: 14 },
  { key: "university_id", header: "الرقم الجامعي", width: 16 },
  { key: "email", header: "البريد الإلكتروني", width: 28 },
  { key: "phone", header: "الهاتف", width: 16 },
  { key: "track", header: "المسار", width: 22 },
  { key: "level", header: "المستوى", width: 10 },
  { key: "gender", header: "النوع", width: 10 },
  { key: "status", header: "الحالة", width: 10 },
  { key: "total_points", header: "إجمالي النقاط", width: 14, numeric: true },
  { key: "attendance_points", header: "الحضور", width: 10, numeric: true },
  { key: "interaction_points", header: "التفاعل", width: 10, numeric: true },
  { key: "assignment_points", header: "الواجبات", width: 10, numeric: true },
  { key: "exam_points", header: "الاختبارات", width: 12, numeric: true },
];

function buildColumns(rows: StudentExportRow[]): ExportColumn[] {
  const withCourses = rows.some((row) => row.courses !== "—");
  if (!withCourses) return BASE_COLUMNS;
  const columns = [...BASE_COLUMNS];
  columns.splice(9, 0, {
    key: "courses",
    header: "المقررات",
    width: 40,
  });
  return columns;
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(value);
}

function metaLine(rows: StudentExportRow[], meta: StudentExportMeta): string {
  return `عدد الطلاب: ${rows.length} · ${meta.filters} · ${formatDate(
    meta.generatedAt ?? new Date(),
  )}`;
}

function fileBase(meta: StudentExportMeta): string {
  const date = (meta.generatedAt ?? new Date()).toISOString().slice(0, 10);
  const safeTitle = meta.title.replace(/[\\/:*?"<>|]+/g, "-").trim();
  return `students-${safeTitle || "export"}-${date}`;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function htmlEscape(value: string): string {
  return xmlEscape(value);
}

function columnName(index: number): string {
  let value = index + 1;
  let name = "";
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
}

function textCell(ref: string, value: string, style: number): string {
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(
    value,
  )}</t></is></c>`;
}

function numberCell(ref: string, value: number, style: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `<c r="${ref}" s="${style}"><v>${safe}</v></c>`;
}

function buildSheetXml(
  rows: StudentExportRow[],
  columns: ExportColumn[],
  meta: StudentExportMeta,
): string {
  const lastColumn = columnName(columns.length - 1);
  const headerRow = 3;
  const firstDataRow = 4;
  const lastRow = Math.max(headerRow, headerRow + rows.length);
  const dimension = `A1:${lastColumn}${lastRow}`;

  const columnXml = columns
    .map(
      (column, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`,
    )
    .join("");

  const title = `<row r="1" ht="30" customHeight="1">${textCell(
    "A1",
    meta.title,
    4,
  )}</row>`;
  const metaRow = `<row r="2" ht="22" customHeight="1">${textCell(
    "A2",
    metaLine(rows, meta),
    5,
  )}</row>`;

  const headers = columns
    .map((column, index) =>
      textCell(`${columnName(index)}${headerRow}`, column.header, 1),
    )
    .join("");

  const dataRows = rows
    .map((row, rowIndex) => {
      const excelRow = firstDataRow + rowIndex;
      const cells = columns
        .map((column, columnIndex) => {
          const ref = `${columnName(columnIndex)}${excelRow}`;
          const value = row[column.key];
          if (column.numeric) {
            return numberCell(ref, Number(value), 3);
          }
          return textCell(ref, String(value ?? ""), 2);
        })
        .join("");
      return `<row r="${excelRow}" ht="22" customHeight="1">${cells}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
  <dimension ref="${dimension}"/>
  <sheetViews>
    <sheetView rightToLeft="1" tabSelected="1" workbookViewId="0">
      <pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/>
      <selection pane="bottomLeft" activeCell="A4" sqref="A4"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultColWidth="12" defaultRowHeight="20"/>
  <cols>${columnXml}</cols>
  <sheetData>
    ${title}
    ${metaRow}
    <row r="${headerRow}" ht="30" customHeight="1">${headers}</row>
    ${dataRows}
  </sheetData>
  <autoFilter ref="A${headerRow}:${lastColumn}${lastRow}"/>
  <mergeCells count="2">
    <mergeCell ref="A1:${lastColumn}1"/>
    <mergeCell ref="A2:${lastColumn}2"/>
  </mergeCells>
  <printOptions horizontalCentered="1"/>
  <pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/>
  <pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="4">
    <font><sz val="11"/><name val="Arial"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
    <font><b/><sz val="14"/><color rgb="FF0B2545"/><name val="Arial"/></font>
    <font><sz val="10"/><color rgb="FF667085"/><name val="Arial"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0B2545"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFDF3D8"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border/>
    <border>
      <left style="thin"><color rgb="FFD9DEE7"/></left>
      <right style="thin"><color rgb="FFD9DEE7"/></right>
      <top style="thin"><color rgb="FFD9DEE7"/></top>
      <bottom style="thin"><color rgb="FFD9DEE7"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top" wrapText="1" readingOrder="2"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" readingOrder="2"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center" readingOrder="2"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

export async function exportStudentsExcel(
  rows: StudentExportRow[],
  meta: StudentExportMeta,
): Promise<void> {
  const { zipSync, strToU8 } = await import("fflate");
  const columns = buildColumns(rows);
  const createdAt = (meta.generatedAt ?? new Date()).toISOString();

  const files: Record<string, string> = {
    "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`,
    "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`,
    "docProps/core.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${xmlEscape(meta.title)}</dc:title>
  <dc:creator>أكاديمية آل الزين</dc:creator>
  <cp:lastModifiedBy>أكاديمية آل الزين</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">${createdAt}</dcterms:created>
</cp:coreProperties>`,
    "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="الطلاب" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
    "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
    "xl/styles.xml": STYLES_XML,
    "xl/worksheets/sheet1.xml": buildSheetXml(rows, columns, meta),
  };

  const zipped = zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, content]) => [name, strToU8(content)]),
    ),
    { level: 6 },
  );

  downloadBlob(
    new Blob([zipped], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `${fileBase(meta)}.xlsx`,
  );
}

export async function exportStudentsWord(
  rows: StudentExportRow[],
  meta: StudentExportMeta,
): Promise<void> {
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Packer,
    PageOrientation,
    Paragraph,
    Table,
    TableCell,
    TableRow,
    TextRun,
    VerticalAlign,
    WidthType,
  } = await import("docx");

  const columns = buildColumns(rows);
  const border = { style: BorderStyle.SINGLE, size: 4, color: "D9DEE7" };

  const headerRow = new TableRow({
    tableHeader: true,
    children: columns.map(
      (column) =>
        new TableCell({
          shading: { fill: "0B2545" },
          verticalAlign: VerticalAlign.CENTER,
          children: [
            new Paragraph({
              bidirectional: true,
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: column.header,
                  bold: true,
                  color: "FFFFFF",
                  size: 16,
                  rightToLeft: true,
                }),
              ],
            }),
          ],
        }),
    ),
  });

  const dataRows = rows.map(
    (row) =>
      new TableRow({
        children: columns.map(
          (column) =>
            new TableCell({
              verticalAlign: VerticalAlign.CENTER,
              children: [
                new Paragraph({
                  bidirectional: true,
                  alignment: column.numeric
                    ? AlignmentType.CENTER
                    : AlignmentType.RIGHT,
                  children: [
                    new TextRun({
                      text: String(row[column.key] ?? ""),
                      size: 16,
                      rightToLeft: true,
                    }),
                  ],
                }),
              ],
            }),
        ),
      }),
  );

  const document = new Document({
    styles: {
      default: {
        document: {
          run: { font: "Arial", size: 18, rightToLeft: true },
          paragraph: { spacing: { after: 60 } },
        },
      },
    },
    sections: [
      {
        properties: {
          page: { size: { orientation: PageOrientation.LANDSCAPE } },
        },
        children: [
          new Paragraph({
            bidirectional: true,
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: meta.title,
                bold: true,
                size: 32,
                color: "0B2545",
                rightToLeft: true,
              }),
            ],
          }),
          new Paragraph({
            bidirectional: true,
            alignment: AlignmentType.RIGHT,
            children: [
              new TextRun({
                text: metaLine(rows, meta),
                size: 16,
                color: "667085",
                rightToLeft: true,
              }),
            ],
          }),
          new Paragraph({ text: "" }),
          new Table({
            visuallyRightToLeft: true,
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: border,
              bottom: border,
              left: border,
              right: border,
              insideHorizontal: border,
              insideVertical: border,
            },
            rows: [headerRow, ...dataRows],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(document);
  downloadBlob(blob, `${fileBase(meta)}.docx`);
}

export function printStudentsPdf(
  rows: StudentExportRow[],
  meta: StudentExportMeta,
): void {
  const columns = buildColumns(rows);
  const title = htmlEscape(meta.title);
  const line = htmlEscape(metaLine(rows, meta));

  const headers = columns
    .map((column) => `<th>${htmlEscape(column.header)}</th>`)
    .join("");

  const body = rows
    .map(
      (row) =>
        `<tr>${columns
          .map(
            (column) =>
              `<td${column.numeric ? ' class="num"' : ""}>${htmlEscape(
                String(row[column.key] ?? ""),
              )}</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${title}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body { margin: 0; color: #16233a; background: #fff; font-family: "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif; direction: rtl; }
    .toolbar { display: flex; justify-content: flex-start; padding: 10px 0; }
    .toolbar button { border: 1px solid #d9dee7; background: #0b2545; color: #fff; border-radius: 6px; padding: 8px 16px; font: inherit; cursor: pointer; }
    h1 { margin: 0 0 4px; font-size: 18pt; color: #0b2545; }
    .meta { margin: 0 0 12px; color: #667085; font-size: 9pt; }
    table { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
    th { background: #0b2545; color: #fff; font-weight: 700; }
    th, td { border: 1px solid #d9dee7; padding: 4px 6px; vertical-align: top; text-align: right; }
    td.num { text-align: center; white-space: nowrap; }
    tbody tr:nth-child(even) { background: #f6f8fb; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    @media print { .no-print { display: none !important; } body { padding: 0; } }
  </style>
</head>
<body>
  <div class="toolbar no-print"><button onclick="window.print()">طباعة / حفظ PDF</button></div>
  <h1>${title}</h1>
  <p class="meta">${line}</p>
  <table>
    <thead><tr>${headers}</tr></thead>
    <tbody>${body}</tbody>
  </table>
</body>
</html>`;

  const printWindow = window.open("", "_blank", "width=1200,height=850");
  if (!printWindow) {
    throw new Error("تعذّر فتح نافذة الطباعة. اسمح بالنوافذ المنبثقة.");
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  window.setTimeout(() => printWindow.print(), 450);
}
