/** Takes the found journals out of the site: an Excel file, or a page to print or save as PDF. */

export type ExportCell = string | number | null

export interface ExportTable {
  title: string
  notes: string[]
  header: string[]
  rows: ExportCell[][]
}

export async function downloadXlsx({ title, notes, header, rows }: ExportTable, fileName: string): Promise<void> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const lines: ExportCell[][] = [[title], ...notes.map((note) => [note]), [], header, ...rows]
  const headerLine = notes.length + 3
  const sheetRows = lines
    .map((cells, index) => {
      const style = index === 0 || index + 1 === headerLine ? ' s="1"' : ''
      return `<row r="${index + 1}">${cells
        .map((cell, column) => {
          if (cell === null || cell === '') return ''
          const address = `${columnName(column)}${index + 1}`
          return typeof cell === 'number'
            ? `<c r="${address}"${style}><v>${cell}</v></c>`
            : `<c r="${address}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`
        })
        .join('')}</row>`
    })
    .join('')
  const widths = header
    .map((name, column) => {
      const longest = Math.max(name.length, ...rows.map((row) => String(row[column] ?? '').length))
      return `<col min="${column + 1}" max="${column + 1}" width="${Math.min(60, longest + 3)}" customWidth="1"/>`
    })
    .join('')

  const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
  const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
  const RELS = 'http://schemas.openxmlformats.org/package/2006/relationships'
  const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  zip.file(
    '[Content_Types].xml',
    `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/></Types>`,
  )
  zip.file(
    '_rels/.rels',
    `${XML}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  )
  zip.file(
    'xl/workbook.xml',
    `${XML}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets><sheet name="Journals" sheetId="1" r:id="rId1"/></sheets></workbook>`,
  )
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `${XML}<Relationships xmlns="${RELS}"><Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OFFICE}/styles" Target="styles.xml"/></Relationships>`,
  )
  zip.file(
    'xl/styles.xml',
    `${XML}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf fontId="1" applyFont="1" xfId="0"/></cellXfs></styleSheet>`,
  )
  zip.file(
    'xl/worksheets/sheet1.xml',
    `${XML}<worksheet xmlns="${MAIN}"><cols>${widths}</cols><sheetData>${sheetRows}</sheetData></worksheet>`,
  )

  const blob = await zip.generateAsync({ type: 'blob', mimeType: `${TYPE}.sheet` })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Opens the print window with the table, where the browser offers «Save as PDF». */
export function printTable({ title, notes, header, rows }: ExportTable): void {
  const frame = document.createElement('iframe')
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0'
  frame.setAttribute('aria-hidden', 'true')
  document.body.append(frame)
  const page = frame.contentDocument
  const view = frame.contentWindow
  if (!page || !view) return

  page.title = title
  const style = page.createElement('style')
  style.textContent = `@page{size:A4 landscape;margin:12mm}body{font:9pt/1.35 Arial,sans-serif;color:#111}h1{font-size:15pt;margin:0 0 6pt}p{margin:0 0 3pt;color:#444}table{width:100%;border-collapse:collapse;margin-top:8pt}th,td{border:.5pt solid #bbb;padding:3pt 4pt;text-align:left;vertical-align:top;overflow-wrap:anywhere}th{background:#eef3ff}tr{break-inside:avoid}`
  page.head.append(style)

  const add = (parent: HTMLElement, tag: string, text?: string) => {
    const element = page.createElement(tag)
    if (text) element.textContent = text
    parent.append(element)
    return element
  }
  add(page.body, 'h1', title)
  for (const note of notes) add(page.body, 'p', note)
  const table = add(page.body, 'table')
  const headRow = add(add(table, 'thead'), 'tr')
  for (const name of header) add(headRow, 'th', name)
  const body = add(table, 'tbody')
  for (const row of rows) {
    const line = add(body, 'tr')
    for (const cell of row) add(line, 'td', cell === null ? '—' : String(cell))
  }

  view.addEventListener('afterprint', () => setTimeout(() => frame.remove(), 500))
  view.focus()
  view.print()
}

function columnName(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : columnName(Math.floor(index / 26) - 1) + columnName(index % 26)
}

function escapeXml(text: string): string {
  return (
    text
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  )
}
