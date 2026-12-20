import { Request, Response } from "express";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

type ImgBBResponse = {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
  };
};

const matchesImageSignature = (buffer: Buffer, mimeType: string): boolean => {
  if (mimeType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }

  if (mimeType === "image/webp") {
    return buffer.length >= 12 && buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
  }

  return false;
};

// Public because registration happens before a user has an account.
// The API key remains on the server and is never sent to the browser.
export const uploadAvatarToImgBB = async (req: Request, res: Response) => {
  try {
    const apiKey = process.env.IMGBB_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        success: false,
        message: "Avatar upload is not configured yet. Please contact the administrator.",
      });
    }

    const image = typeof req.body?.image === "string" ? req.body.image : "";
    const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "";

    if (!ALLOWED_MIME_TYPES.includes(mimeType as (typeof ALLOWED_MIME_TYPES)[number])) {
      return res.status(400).json({
        success: false,
        message: "Please upload a JPG, PNG, or WebP image.",
      });
    }

    const base64Image = image.includes(",") ? image.slice(image.indexOf(",") + 1) : image;
    if (!base64Image || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64Image)) {
      return res.status(400).json({
        success: false,
        message: "The selected image is invalid.",
      });
    }

    const imageBuffer = Buffer.from(base64Image, "base64");
    if (
      imageBuffer.length === 0 ||
      imageBuffer.length > MAX_AVATAR_BYTES ||
      imageBuffer.toString("base64").replace(/=+$/, "") !== base64Image.replace(/=+$/, "")
    ) {
      return res.status(400).json({
        success: false,
        message: "Image must be valid and no larger than 5 MB.",
      });
    }

    if (!matchesImageSignature(imageBuffer, mimeType)) {
      return res.status(400).json({
        success: false,
        message: "The image content does not match its file type.",
      });
    }

    const form = new FormData();
    form.append("image", base64Image);

    const uploadUrl = new URL("https://api.imgbb.com/1/upload");
    uploadUrl.searchParams.set("key", apiKey);

    const response = await fetch(uploadUrl, {
      method: "POST",
      body: form,
    });

    const result = (await response.json()) as ImgBBResponse;
    if (!response.ok || !result.success || !result.data?.url) {
      console.error("ImgBB upload failed with status:", response.status);
      return res.status(502).json({
        success: false,
        message: "Image upload failed. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Avatar uploaded successfully.",
      data: {
        url: result.data.url,
        displayUrl: result.data.display_url || result.data.url,
      },
    });
  } catch (error) {
    console.error("Avatar upload error:", error instanceof Error ? error.message : "Unknown error");
    return res.status(502).json({
      success: false,
      message: "Could not upload the image right now. Please try again.",
    });
  }
};
