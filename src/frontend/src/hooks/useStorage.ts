import { HttpAgent } from "@icp-sdk/core/agent";
import { useCallback, useState } from "react";
import { loadConfig } from "../config";
import { StorageClient } from "../utils/StorageClient";
import { useInternetIdentity } from "./useInternetIdentity";

export function useStorage() {
  const { identity } = useInternetIdentity();
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const uploadFile = useCallback(
    async (file: File): Promise<{ hash: string; url: string }> => {
      if (!identity) throw new Error("Not authenticated");

      setIsUploading(true);
      setUploadProgress(0);

      try {
        const config = await loadConfig();
        const agent = new HttpAgent({
          identity,
          host: config.backend_host,
        });

        const storageClient = new StorageClient(
          config.bucket_name,
          config.storage_gateway_url,
          config.backend_canister_id,
          config.project_id,
          agent,
        );

        const bytes = new Uint8Array(await file.arrayBuffer());
        const { hash } = await storageClient.putFile(bytes, (pct) => {
          setUploadProgress(pct);
        });

        const url = await storageClient.getDirectURL(hash);
        return { hash, url };
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    },
    [identity],
  );

  return { uploadFile, isUploading, uploadProgress };
}
