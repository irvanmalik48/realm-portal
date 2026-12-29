import Link from "next/link";
import { Page } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <Page
      title="This page does not exist"
      description="The link may be old, or what it pointed to was deleted."
    >
      <Link
        href="/account"
        transitionTypes={["nav-back"]}
        className={buttonVariants({ variant: "outline" })}
      >
        Go to your account
      </Link>
    </Page>
  );
}
