import crypto from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { authorizeApiRequest } from "@/lib/auth/guards";
import { ROLES } from "@/lib/auth/roles";
import { handleApiError } from "@/lib/utils/api-response";

const MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

type SupportedImageExt = "jpg" | "png" | "webp";

function detectImageExtension(
  buffer: Buffer,
  mimeType: string
): SupportedImageExt | null {
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  if (isJpeg && (mimeType === "image/jpeg" || mimeType === "image/jpg" || mimeType === "")) {
    return "jpg";
  }

  const isPng =
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  if (isPng && (mimeType === "image/png" || mimeType === "")) {
    return "png";
  }

  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  if (isWebp && (mimeType === "image/webp" || mimeType === "")) {
    return "webp";
  }

  return null;
}

export async function POST(request: Request) {
  const authResult = await authorizeApiRequest([ROLES.ADMIN]);
  if (!authResult.authorized) return authResult.response;

  try {
    const formData = await request.formData();
    const rawFile = formData.get("file");

    if (!(rawFile instanceof File)) {
      return NextResponse.json(
        { error: "File gambar wajib dipilih." },
        { status: 400 }
      );
    }

    if (rawFile.size <= 0) {
      return NextResponse.json(
        { error: "File gambar kosong atau tidak valid." },
        { status: 400 }
      );
    }

    if (rawFile.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 3 MB." },
        { status: 400 }
      );
    }

    const arrayBuffer = await rawFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext = detectImageExtension(buffer, rawFile.type.toLowerCase());

    if (!ext) {
      return NextResponse.json(
        { error: "Format gambar harus JPG, JPEG, PNG, atau WEBP." },
        { status: 400 }
      );
    }

    const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "products");
    await mkdir(uploadDir, { recursive: true });
    await writeFile(path.join(uploadDir, filename), buffer);

    return NextResponse.json(
      {
        url: `/uploads/products/${filename}`,
        message: "Gambar produk berhasil diunggah.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
