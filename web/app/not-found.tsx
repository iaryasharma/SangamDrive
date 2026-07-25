import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <h1 className="text-[32px]/leading-[40px] font-bold text-text-primary">
        Page not found
      </h1>
      <p className="max-w-md text-[16px]/leading-6 text-text-secondary">
        That page doesn&apos;t exist. Head back to SangamDrive to keep going.
      </p>
      <Link
        href="/"
        className="inline-flex h-10 items-center justify-center rounded-md bg-primary-500 px-4 text-[14px] leading-5 font-medium text-on-primary transition-colors duration-150 hover:bg-primary-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
      >
        Go to home
      </Link>
    </div>
  );
}
