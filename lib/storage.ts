import fs from "fs/promises";
import path from "path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { prisma } from "./db";
import { ValidationError } from "./errors";

const MAX_UPLOAD_SIZE_MB = Number(process.env.MAX_UPLOAD_SIZE_MB ?? "10");
const MAX_SIZE = MAX_UPLOAD_SIZE_MB * 1024 * 1024;
const ALLOWED_TYPES =
  process.env.ALLOWED_UPLOAD_MIME_TYPES?.split(",").map((t) => t.trim()).filter(Boolean) ??
  ["image/png", "image/jpeg", "application/pdf"];
const ALLOWED_EXTENSIONS =
  process.env.ALLOWED_UPLOAD_EXTENSIONS?.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean) ??
  ["png", "jpg", "jpeg", "pdf"];

const STORAGE_DRIVER = (process.env.STORAGE_DRIVER ?? "local").toLowerCase();
if (STORAGE_DRIVER === "local" && process.env.VERCEL === "1") {
  console.warn(
    "[storage] STORAGE_DRIVER=local em ambiente Vercel (FS efemero). Configure STORAGE_DRIVER=s3 e bucket duravel para producao."
  );
}

function isDangerous(filename: string) {
  return /\.(exe|bat|cmd|sh|ps1|js|mjs)$/i.test(filename);
}

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
}

export function validateFile(file: File) {
  if (!(file instanceof File)) throw new ValidationError("Arquivo invalido");
  if (isDangerous(file.name)) throw new ValidationError("Tipo de arquivo nao permitido");
  if (!ALLOWED_TYPES.includes(file.type)) throw new ValidationError("Formato de arquivo nao permitido");
  if (file.size > MAX_SIZE) throw new ValidationError(`Arquivo excede o limite de ${MAX_UPLOAD_SIZE_MB}MB`);
  const ext = path.extname(file.name).replace(".", "").toLowerCase();
  if (ext && !ALLOWED_EXTENSIONS.includes(ext)) throw new ValidationError("Extensao de arquivo nao permitida");
}

export async function saveFileLocally(file: File, portalHash: string) {
  validateFile(file);
  const uploadRoot = process.env.UPLOAD_DIR ?? "public/uploads";
  const buffer = Buffer.from(await file.arrayBuffer());
  const folder = path.join(uploadRoot, portalHash);
  await fs.mkdir(folder, { recursive: true });
  const safeName = `${Date.now()}-${sanitizeFileName(file.name)}`;
  const fullPath = path.join(folder, safeName);
  await fs.writeFile(fullPath, buffer);

  // Em ambientes serverless (Vercel/Netlify) o disco e efemero.
  // Troque saveFileLocally por integracao S3/R2 em producao.
  const relativePath = fullPath.includes("public")
    ? fullPath.substring(fullPath.indexOf("public") + "public".length)
    : fullPath;
  const url = relativePath.startsWith("/") ? relativePath : `/${relativePath}`;

  return {
    url,
    fileName: safeName,
    fileSize: file.size,
  };
}

function getS3Client() {
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const region = process.env.S3_REGION;
  if (!accessKeyId || !secretAccessKey || !region) {
    throw new ValidationError("Credenciais S3 incompletas");
  }
  return new S3Client({
    region,
    endpoint: process.env.S3_ENDPOINT,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: !!process.env.S3_ENDPOINT, // bom para R2/MinIO
  });
}

export async function saveFileToS3(file: File, portalHash: string) {
  validateFile(file);
  const bucket = process.env.S3_BUCKET;
  if (!bucket) throw new ValidationError("S3_BUCKET nao configurado");

  const safeName = `${Date.now()}-${sanitizeFileName(file.name)}`;
  const key = `${portalHash}/${safeName}`;
  const client = getS3Client();
  const buffer = Buffer.from(await file.arrayBuffer());

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: file.type,
      // ACL publica simplifica URLs diretas. Para dados sensiveis, use bucket privado + URLs assinadas.
      ACL: "public-read",
    })
  );

  const baseUrl = process.env.S3_PUBLIC_BASE_URL ?? "";
  const url = baseUrl ? `${baseUrl.replace(/\/$/, "")}/${key}` : `https://${bucket}.s3.${process.env.S3_REGION}.amazonaws.com/${key}`;

  return {
    url,
    fileName: safeName,
    fileSize: file.size,
  };
}

export async function saveFile(file: File, portalHash: string) {
  if (STORAGE_DRIVER === "s3") {
    return saveFileToS3(file, portalHash);
  }
  // default para dev/local
  return saveFileLocally(file, portalHash);
}

export async function recordFileUpload({
  portalId,
  clientId,
  playbookQuestionId,
  url,
  fileName,
  fileSize,
}: {
  portalId: string;
  clientId: string;
  playbookQuestionId?: string;
  url: string;
  fileName: string;
  fileSize: number;
}) {
  return prisma.fileUpload.create({
    data: {
      onboardingPortalId: portalId,
      clientId,
      playbookQuestionId,
      url,
      fileName,
      fileSize,
    },
  });
}
