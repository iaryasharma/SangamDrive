import { AccountCardSkeleton, PageHeaderSkeleton } from "@/components/ui/skeleton";

export default function AccountsLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeaderSkeleton />
      <ul className="flex flex-col gap-4">
        <li>
          <AccountCardSkeleton />
        </li>
        <li>
          <AccountCardSkeleton />
        </li>
      </ul>
    </div>
  );
}
