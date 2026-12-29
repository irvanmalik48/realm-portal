"use client";

import { useEffect, useState } from "react";
import {
  nextStepUrl,
  POPUP_CHANNEL,
  type PopupMessage,
  parsePopupResult,
} from "@/lib/popup-sign-in";

const ANSWER_WAIT_MS = 2000;

/** Passes the result to the sign-in page and closes, or carries on here if that page is gone. */
export function PopupHandover({ completionUrl }: { completionUrl: string }) {
  const [status, setStatus] = useState<"working" | "done" | "empty">("working");

  useEffect(() => {
    const result = parsePopupResult(window.location.hash);
    if (!result) {
      setStatus("empty");
      return;
    }
    const channel = new BroadcastChannel(POPUP_CHANNEL);
    const timer = setTimeout(() => {
      channel.close();
      window.location.replace(nextStepUrl(result, completionUrl));
    }, ANSWER_WAIT_MS);
    channel.onmessage = ({ data }: MessageEvent<PopupMessage>) => {
      if (
        data.type !== "received" ||
        data.authRequestId !== result.authRequestId
      )
        return;
      clearTimeout(timer);
      setStatus("done");
      window.close();
    };
    channel.postMessage({ type: "result", ...result } satisfies PopupMessage);
    return () => {
      clearTimeout(timer);
      channel.close();
    };
  }, [completionUrl]);

  return (
    <p role="status">
      {status === "working"
        ? "Finishing your sign-in."
        : status === "done"
          ? "You can close this window and go back to the sign-in page."
          : "There is no sign-in to finish. You can close this window."}
    </p>
  );
}
