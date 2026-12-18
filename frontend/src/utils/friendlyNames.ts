/**
 * Converts internal dataset identifiers like `metal_pipe_001` or `metal_pipe_001.png`
 * into plain-English labels like `Pipe Scan 01` for public-facing pages.
 */
export function formatFriendlyScanName(scanIdOrFilename: string): string {
  const match = scanIdOrFilename.match(/metal_pipe_(\d+)/i);
  if (match) {
    const num = Number.parseInt(match[1], 10);
    return `Pipe Scan ${String(num).padStart(2, '0')}`;
  }
  return scanIdOrFilename;
}
