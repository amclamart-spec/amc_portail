const path = require('path');

const MIME_BY_EXTENSION = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.heic': 'image/heic',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.txt': 'text/plain',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
};

function mimeTypeFromFileName(fileName) {
  return MIME_BY_EXTENSION[path.extname(String(fileName || '')).toLowerCase()] || 'application/octet-stream';
}

// Nom et type d'un fichier envoyé par le navigateur. Un fichier choisi depuis un
// téléphone (Drive, Fichiers…) arrive parfois sans extension : le type fourni par le
// navigateur sert alors à la retrouver, sinon le fichier ne s'ouvrirait pas une fois
// téléchargé.
function resolveUploadedFile(fileName, browserMimeType) {
  const name = String(fileName || 'piece-jointe').trim().slice(0, 200) || 'piece-jointe';
  const mimeType = mimeTypeFromFileName(name);
  if (mimeType !== 'application/octet-stream') return { fileName: name, mimeType };
  const extension = Object.keys(MIME_BY_EXTENSION).find((ext) => MIME_BY_EXTENSION[ext] === browserMimeType);
  if (!extension) return { fileName: name, mimeType };
  return { fileName: `${name}${extension}`, mimeType: browserMimeType };
}

// Type reconnu d'après les premiers octets, quand ni le nom ni le navigateur ne le donnent.
function sniffMimeType(buffer) {
  if (!buffer || buffer.length < 4) return null;
  if (buffer.subarray(0, 4).toString('latin1') === '%PDF') return 'application/pdf';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer[0] === 0x89 && buffer.subarray(1, 4).toString('latin1') === 'PNG') return 'image/png';
  return null;
}

// Envoie un fichier stocké en base en téléchargement (nom UTF-8 conservé).
function sendFileBuffer(res, { fileName, mimeType, data }) {
  const asciiName = fileName.replace(/[^ -~]/g, '_').replace(/"/g, '');
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Length', data.length);
  res.setHeader('Content-Disposition', `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`);
  res.setHeader('Cache-Control', 'private, no-store');
  return res.send(data);
}

module.exports = { mimeTypeFromFileName, resolveUploadedFile, sniffMimeType, sendFileBuffer };
