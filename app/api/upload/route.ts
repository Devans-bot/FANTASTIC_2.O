import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const fieldKey = formData.get("fieldKey") as string;
    const formId = formData.get("formId") as string;

    if (!file || !fieldKey || !formId) {
      return NextResponse.json({ error: "Missing file, fieldKey, or formId" }, { status: 400 });
    }

    // Validate type (FR-F1: images/videos)
    const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
    const validVideoTypes = ["video/mp4", "video/quicktime"];
    const isValidType = validImageTypes.includes(file.type) || validVideoTypes.includes(file.type);

    if (!isValidType) {
      return NextResponse.json({ error: "Invalid file type. Only JPEG, PNG, WEBP images and MP4, MOV videos are allowed." }, { status: 400 });
    }

    // Validate size (FR-F2: 10MB for image, 50MB for video)
    const isVideo = validVideoTypes.includes(file.type);
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;

    if (file.size > maxSize) {
      const limitMb = isVideo ? "50MB" : "10MB";
      return NextResponse.json({ error: `File size exceeds ${limitMb} limit.` }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const fileExt = file.name.split(".").pop() || "bin";
    const uniqueFileName = `${fieldKey}-${randomUUID()}.${fileExt}`;
    const storagePath = `orders/pending-${formId}/${uniqueFileName}`;

    const supabaseAdmin = createAdminClient();

    const { error: uploadError } = await supabaseAdmin.storage
      .from("orders")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return NextResponse.json({ error: "Storage upload failed: " + uploadError.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      storagePath,
      mimeType: file.type,
      sizeBytes: file.size,
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Internal server error: " + err.message }, { status: 500 });
  }
}
