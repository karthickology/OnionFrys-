
import { createDigitalServerClient } from "./supabase";
import { createDigitalStorageClient } from "./storage";

const BUCKET = "digital-files";

export async function getDigitalDownloadUrl(grantId) {
  // Verify the signed-in customer using their session.
  const supabase = await createDigitalServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Please sign in to download this product." };
  }

  // Service-role client is used only on the server.
  const admin = createDigitalStorageClient();

  const { data: grant, error: grantError } = await admin
    .from("digital_download_grants")
    .select("*")
    .eq("id", grantId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (grantError || !grant) {
    return { error: "Download permission not found." };
  }

  if (grant.status !== "active") {
    return { error: "This download is not currently available." };
  }

  if (grant.expires_at && new Date(grant.expires_at) <= new Date()) {
    return { error: "This download link has expired." };
  }

  if (
    grant.download_limit !== null &&
    grant.download_count >= grant.download_limit
  ) {
    return { error: "Your download limit has been reached." };
  }

  // Use the assigned file, or the latest current file.
  let fileQuery = admin
    .from("digital_product_files")
    .select("id, storage_path, file_name")
    .eq("product_id", grant.product_id);

  if (grant.file_id) {
    fileQuery = fileQuery.eq("id", grant.file_id);
  } else {
    fileQuery = fileQuery
      .eq("is_current", true)
      .order("version", { ascending: false })
      .limit(1);
  }

  const { data: files, error: fileError } = await fileQuery;

  const file = files?.[0];

  if (fileError || !file) {
    return { error: "The digital file is currently unavailable." };
  }

  // Generate a short-lived signed URL.
  const { data: signed, error: signedError } = await admin.storage
    .from(BUCKET)
    .createSignedUrl(file.storage_path, 60, {
      download: file.file_name,
    });

  if (signedError || !signed?.signedUrl) {
    return { error: "Unable to create your download link." };
  }

  // Record the download and update the customer's download count.
  const { error: updateError } = await admin
    .from("digital_download_grants")
    .update({
      download_count: grant.download_count + 1,
    })
    .eq("id", grant.id)
    .eq("user_id", user.id)
    .eq("status", "active")
    .eq("download_count", grant.download_count);

  if (updateError) {
    return { error: "Unable to record this download. Please try again." };
  }

  const { error: logError } = await admin
    .from("digital_download_logs")
    .insert({
      grant_id: grant.id,
      user_id: user.id,
      product_id: grant.product_id,
      file_id: file.id,
    });

  if (logError) {
    return { error: "Unable to record this download. Please try again." };
  }

  return {
    url: signed.signedUrl,
  };
}
