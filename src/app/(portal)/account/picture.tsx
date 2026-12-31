"use client";

import { ImageUp, Loader2 } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Avatar } from "@/components/avatar";
import { PlainImage } from "@/components/plain-image";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { cropSquare } from "@/lib/crop-image";
import { type AccountState, setPictureUrl, uploadPicture } from "./actions";

type Props = {
  name: string;
  url: string | null;
  /** Pictures of the connected Google and GitHub accounts. */
  suggestions: { label: string; url: string }[];
};

/** The profile picture with everything that can be done to it. */
export function Picture({ name, url, suggestions }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [state, setState] = useState<AccountState>({});
  const [pending, startTransition] = useTransition();

  const clear = () => {
    if (source) URL.revokeObjectURL(source);
    setSource(null);
    if (fileInput.current) fileInput.current.value = "";
  };

  const open = () => {
    setState({});
    setIsOpen(true);
  };

  const run = (action: () => Promise<AccountState>) =>
    startTransition(async () => {
      let result: AccountState;
      try {
        result = await action();
      } catch {
        result = { error: "The picture could not be saved. Try again." };
      }
      setState(result);
      if (!result.error) setIsOpen(false);
    });

  const choose = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setState({ error: "Choose an image file." });
      return;
    }
    clear();
    setState({});
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setSource(URL.createObjectURL(file));
  };

  const save = () => {
    if (!source || !area) return;
    run(async () => {
      const form = new FormData();
      form.set("file", await cropSquare(source, area));
      return uploadPicture(form);
    });
  };

  return (
    <div className="flex items-center gap-5">
      <Avatar
        name={name}
        url={url}
        alt="Your profile"
        className="size-20 rounded-xl text-2xl"
      />
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={open}>
            Change picture
          </Button>
          {url ? (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => run(() => setPictureUrl(""))}
            >
              Remove
            </Button>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {state.error ?? state.message ?? (url ? null : "No picture yet.")}
        </p>
      </div>

      <Dialog
        open={isOpen}
        onOpenChange={setIsOpen}
        // Not before it has faded out
        onOpenChangeComplete={(shown) => {
          if (!shown) clear();
        }}
      >
        <DialogContent
          data-lenis-prevent
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
        >
          <DialogHeader>
            <DialogTitle>Change picture</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-5">
            {state.error ? (
              <Alert variant="destructive">
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              aria-label="Picture file"
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => choose(event.target.files?.[0])}
            />
            {source ? (
              <>
                <div className="relative aspect-square overflow-hidden rounded-lg bg-black">
                  <Cropper
                    image={source}
                    crop={crop}
                    zoom={zoom}
                    aspect={1}
                    showGrid={false}
                    onCropChange={setCrop}
                    onZoomChange={setZoom}
                    onCropComplete={(_, pixels) => setArea(pixels)}
                  />
                </div>
                <Field>
                  <span className="text-sm font-medium" aria-hidden>
                    Zoom
                  </span>
                  <Slider
                    aria-label="Zoom"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onValueChange={setZoom}
                  />
                </Field>
                <div className="flex justify-between gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => fileInput.current?.click()}
                  >
                    Choose another
                  </Button>
                  <Button
                    type="button"
                    disabled={pending || !area}
                    onClick={save}
                  >
                    {pending ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : null}
                    Save picture
                  </Button>
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    choose(event.dataTransfer.files[0]);
                  }}
                  className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-4 py-10 text-sm text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <ImageUp className="size-5" aria-hidden />
                  Choose a picture or drop it here
                </button>
                {suggestions.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((item) => (
                      <Button
                        key={item.label}
                        type="button"
                        variant="outline"
                        disabled={pending}
                        onClick={() => run(() => setPictureUrl(item.url))}
                      >
                        <PlainImage
                          src={item.url}
                          alt=""
                          className="size-5 rounded object-cover"
                        />
                        Use {item.label} picture
                      </Button>
                    ))}
                  </div>
                ) : null}
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const address = new FormData(event.currentTarget).get(
                      "url",
                    );
                    run(() => setPictureUrl(String(address).trim()));
                  }}
                >
                  <Field>
                    <FieldLabel htmlFor="picture-url">
                      Or use an image address
                    </FieldLabel>
                    <div className="flex gap-2">
                      <Input
                        id="picture-url"
                        name="url"
                        type="url"
                        placeholder="https://"
                        required
                      />
                      <Button
                        type="submit"
                        variant="outline"
                        disabled={pending}
                      >
                        Use
                      </Button>
                    </div>
                  </Field>
                </form>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
