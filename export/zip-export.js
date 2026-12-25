import { ERROR_MESSAGES, escapeXml, hasPublicDomain } from "../business/validation.js";
import { exportHTML, getAssetFiles } from "./html-export.js";

export function isZipAvailable() {
  return typeof globalThis !== "undefined" && typeof globalThis.JSZip === "function";
}

export function buildRobotsTxt(domain) {
  return `User-agent: *\nAllow: /\n\nSitemap: https://${domain}/sitemap.xml\n`;
}

export function buildSitemapXml(domain, project) {
  const updated = String((project && project.updatedAt) || "");
  const created = String((project && project.createdAt) || "");
  const lastmod = (/^\d{4}-\d{2}-\d{2}/.test(updated) ? updated : created).slice(0, 10);
  const domainXml = escapeXml(domain);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://${domainXml}/</loc>
${lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>\n` : ""}  </url>
</urlset>
`;
}

export async function exportZIP(project) {
  const JSZipCtor = typeof globalThis !== "undefined" ? globalThis.JSZip : undefined;
  if (typeof JSZipCtor !== "function") {
    throw new Error(ERROR_MESSAGES.zipMissing);
  }

  const { html, css } = exportHTML(project);
  const zip = new JSZipCtor();
  zip.file("index.html", html);
  zip.file("styles.css", css);

  getAssetFiles(project).forEach((file) => {
    const parts = String(file.asset.dataUrl || "").split(",");
    const base64 = parts.length > 1 ? parts[1] : "";
    zip.file(file.path, base64, { base64: true, createFolders: false });
  });

  const domain = hasPublicDomain(project.profile && project.profile.domain)
    ? project.profile.domain.trim().toLowerCase()
    : "";
  if (domain) {
    zip.file("robots.txt", buildRobotsTxt(domain));
    zip.file("sitemap.xml", buildSitemapXml(domain, project));
  }

  return zip.generateAsync({
    type: "blob",
    mimeType: "application/zip",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
