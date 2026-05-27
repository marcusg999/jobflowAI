// Node.js runtime only — do not import in Edge routes.

export async function parsePdf(buffer: Buffer): Promise<string> {
  // Import the internal lib directly — pdf-parse's index.js runs a test that
  // tries to open ./test/data/05-versions-space.pdf which doesn't exist in Next.js.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfParse = (await import("pdf-parse/lib/pdf-parse.js" as any)).default;
  const data = await pdfParse(buffer);
  return data.text;
}
