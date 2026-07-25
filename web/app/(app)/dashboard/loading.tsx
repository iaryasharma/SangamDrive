import {
  FileListSkeleton,
  PageHeaderSkeleton,
  StorageSummarySkeleton,
  VolumeGridSkeleton,
} from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-10 px-4 py-10 sm:px-6 lg:px-8">
      <PageHeaderSkeleton />
      <StorageSummarySkeleton />
      <VolumeGridSkeleton />
      <FileListSkeleton rows={4} />
    </div>
  );
}
